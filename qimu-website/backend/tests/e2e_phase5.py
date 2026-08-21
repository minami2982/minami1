"""Phase 5 全链路联调测试：权限矩阵 / 双语回退 / JWT 刷新与过期 / 限流 / 上传约束 / XSS 存储 / 性能 P95

运行：python tests/e2e_phase5.py
"""
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)
PASS = 0
FAIL = 0


def check(name: str, cond: bool, extra: str = "") -> None:
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f"  ✅ {name} {extra}")
    else:
        FAIL += 1
        print(f"  ❌ {name} {extra}")


def login(u: str, p: str) -> str:
    r = client.post("/api/admin/login", json={"username": u, "password": p})
    return r.json()["access_token"]


def auth(t: str) -> dict:
    return {"Authorization": f"Bearer {t}"}


SA = login("admin", "admin123")
ED = login("editor", "editor123")
HR = login("hr", "hr123")

print("== 1. 三角色权限矩阵（9 模块 × 3 角色） ==")
# (模块, 角色可访问列表)
matrix = {
    "categories": ["super_admin", "editor"],
    "products": ["super_admin", "editor"],
    "cases": ["super_admin", "editor"],
    "news": ["super_admin", "editor"],
    "pages/about": ["super_admin", "editor"],
    "jobs": ["super_admin", "hr"],
    "applicants": ["super_admin", "hr"],
    "bookings": ["super_admin", "hr"],
    "users": ["super_admin"],
}
role_tokens = {"super_admin": SA, "editor": ED, "hr": HR}
for module, allowed in matrix.items():
    for role, token in role_tokens.items():
        r = client.get(f"/api/admin/{module}", headers=auth(token))
        expect = 200 if role in allowed else 403
        check(f"{module} · {role} → {expect}", r.status_code == expect, f"实际 {r.status_code}")

print("== 2. 双语回退（en 缺失回退 zh） ==")
r_zh = client.get("/api/news?lang=zh&cat=company")
r_en = client.get("/api/news?lang=en&cat=company")
check("zh/en 列表均有数据", r_zh.json()["total"] == r_en.json()["total"] >= 2)
en_titles = [n["title"] for n in r_en.json()["items"]]
check("en 列表无空标题（回退生效）", all(t for t in en_titles))

print("== 3. JWT 过期与刷新 ==")
from datetime import datetime, timedelta, timezone  # noqa: E402

from jose import jwt as jose_jwt  # noqa: E402

from app.config import get_settings  # noqa: E402

# 构造真正过期的 token（exp 在过去 5 分钟）
_expired_payload = {
    "sub": "1",
    "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
    "iat": datetime.now(timezone.utc) - timedelta(hours=3),
    "type": "access",
}
expired = jose_jwt.encode(_expired_payload, get_settings().SECRET_KEY, algorithm="HS256")
r = client.get("/api/admin/me", headers=auth("invalid.token.here"))
check("伪造 token → 401", r.status_code == 401)
r = client.get("/api/admin/me", headers=auth(expired))
check("过期 token → 401", r.status_code == 401)

# 刷新轮换
r = client.post("/api/admin/login", json={"username": "editor", "password": "editor123"})
rt = r.json()["refresh_token"]
r1 = client.post("/api/admin/refresh", json={"refresh_token": rt})
check("refresh 成功", r1.status_code == 200)
r2 = client.post("/api/admin/refresh", json={"refresh_token": rt})
check("旧 refresh 轮换后失效", r2.status_code == 401)

print("== 4. 登录限流 ==")
# 注意：反枚举策略下，不存在的用户直接 401 且不计锁定；限流仅对真实账号生效。
# 使用 admin（SA 令牌仅在最顶部签发一次，后续不再登录，锁定不影响后续用例）。
brute_user = "admin"
codes = [client.post("/api/admin/login", json={"username": brute_user, "password": "wrong-password"}).status_code for _ in range(5)]
check("连续 5 次失败锁定（429）", codes[-1] == 429, f"第5次 {codes[-1]}")

print("== 5. 上传约束 ==")
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("evil.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml")},
    headers=auth(ED),
)
check("拒绝 SVG（禁用脚本类）", r.status_code == 422)
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("x.html", b"<html>", "text/html")},
    headers=auth(ED),
)
check("拒绝 HTML", r.status_code == 422)
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("fake.png", b"MZ\x90\x00binary", "image/png")},
    headers=auth(ED),
)
check("拒绝伪造 PNG（Pillow 校验）", r.status_code == 422)
big = b"a" * (5 * 1024 * 1024 + 1)
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("big.png", big, "image/png")},
    headers=auth(ED),
)
check("拒绝超 5MB", r.status_code == 422)
r = client.post(
    "/api/admin/upload/resume",
    files={"file": ("evil.exe", b"MZ", "application/octet-stream")},
    headers=auth(HR),
)
check("拒绝 exe 简历", r.status_code == 422)

print("== 6. XSS 存储完整性（前端负责渲染过滤） ==")
xss_payload = '<p>正常文本</p><script>alert(1)</script><img src=x onerror=alert(2)>'
r = client.post(
    "/api/admin/news",
    json={"category": "company", "title_zh": "XSS 测试", "body_zh": xss_payload, "is_published": True,
          "publish_time": "2026-01-01T00:00:00Z"},
    headers=auth(ED),
)
check("创建含 XSS payload 新闻", r.status_code == 201)
nid = r.json()["id"]
r = client.get(f"/api/news/{nid}")
check("前端读取原始 HTML（sanitize 在前端渲染时执行）", r.status_code == 200 and "<script>" in r.json()["body"])

print("== 7. 公开接口性能（P95） ==")
endpoints = ["/api/home", "/api/categories", "/api/products?page=1", "/api/news?cat=company", "/api/jobs?type=social", "/api/cases"]
for ep in endpoints:
    lat = []
    for _ in range(20):
        t0 = time.perf_counter()
        r = client.get(ep)
        lat.append((time.perf_counter() - t0) * 1000)
    lat.sort()
    p95 = lat[int(len(lat) * 0.95) - 1]
    avg = statistics.mean(lat)
    status = "OK" if p95 <= 300 else "SLOW"
    check(f"{ep} P95={p95:.1f}ms avg={avg:.1f}ms（≤300ms）", p95 <= 300, f"[{status}]")

print("== 8. 资源下线后前台访问 ==")
# 案例软下线 → 前台 404
cid = client.get("/api/cases").json()["items"][0]["id"]
r = client.delete(f"/api/admin/cases/{cid}", headers=auth(ED))
check("案例软下线", r.status_code == 200)
r = client.get(f"/api/cases/{cid}")
check("下架案例前台 404", r.status_code == 404)
r = client.put(f"/api/admin/cases/{cid}", json={"status": "online"}, headers=auth(ED))
check("案例恢复上线", r.status_code == 200)
r = client.get(f"/api/cases/{cid}")
check("恢复后前台 200", r.status_code == 200)

print(f"\n=== Phase 5 联调结果：通过 {PASS} 项，失败 {FAIL} 项 ===")
sys.exit(1 if FAIL else 0)
