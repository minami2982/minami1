"""Phase 1 冒烟测试：认证 + 限流 + 上传 + 权限（可重复运行）

运行：python tests/smoke_phase1.py
"""
import io
import sys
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


# ---------- 1. 健康检查 ----------
r = client.get("/api/health")
check("健康检查", r.status_code == 200)

# ---------- 2. 登录：正确/错误 ----------
r = client.post("/api/admin/login", json={"username": "admin", "password": "admin123"})
check("登录成功（admin/admin123）", r.status_code == 200, f"→ {r.status_code}")
login = r.json()
access = login.get("access_token", "")
refresh = login.get("refresh_token", "")
check("响应含 access/refresh token", bool(access and refresh))
check("响应含用户角色", login.get("user", {}).get("role") == "super_admin")

r = client.post("/api/admin/login", json={"username": "admin", "password": "wrong-password"})
check("错误密码拒绝", r.status_code == 401 and r.json().get("code") == 40101)

# ---------- 3. 登录限流（用真实账号验证锁定；不存在用户名不再被锁定，避免账号枚举 DoS） ----------
codes = []
for _ in range(5):
    r = client.post("/api/admin/login", json={"username": "admin", "password": "wrong-password"})
    codes.append(r.status_code)
check("连续 5 次失败后锁定", codes[-1] == 429, f"→ 第5次 {codes[-1]}")
r = client.post("/api/admin/login", json={"username": "admin", "password": "wrong-password"})
check("锁定期间继续拒绝", r.status_code == 429)

# ---------- 4. me（Access Token） ----------
r = client.get("/api/admin/me", headers={"Authorization": f"Bearer {access}"})
check("me 接口", r.status_code == 200 and r.json().get("username") == "admin")

# ---------- 5. 无 token 访问受保护接口 ----------
r = client.get("/api/admin/me")
check("无 token 返回 401", r.status_code == 401)

# ---------- 6. refresh 轮换 ----------
r = client.post("/api/admin/refresh", json={"refresh_token": refresh})
check("refresh 成功", r.status_code == 200)
new_refresh = r.json().get("refresh_token", "")
r = client.post("/api/admin/refresh", json={"refresh_token": refresh})
check("旧 refresh 轮换后失效", r.status_code == 401)

# ---------- 7. 上传：合法图片 ----------
png = io.BytesIO()
from PIL import Image  # noqa: E402

Image.new("RGB", (10, 10), "#6B4A35").save(png, format="PNG")
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("test.png", png.getvalue(), "image/png")},
    headers={"Authorization": f"Bearer {access}"},
)
check("上传合法 PNG", r.status_code == 201 and r.json().get("url", "").startswith("/uploads/images/"),
      f"→ {r.json() if r.status_code != 201 else r.json()['url']}")
img_url = r.json().get("url", "")

# ---------- 8. 上传：非法类型（svg 伪装 png） ----------
fake = b"<svg xmlns='http://www.w3.org/2000/svg'></svg>"
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("x.svg", fake, "image/svg+xml")},
    headers={"Authorization": f"Bearer {access}"},
)
check("拒绝 SVG", r.status_code == 422)

# 超过 5MB（确定性构造，避免 JPEG 压缩不确定性）
big = b"\xff" * (5 * 1024 * 1024 + 1024)
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("big.png", big, "image/png")},
    headers={"Authorization": f"Bearer {access}"},
)
check("拒绝超大图片", r.status_code == 422)

# ---------- 9. 角色权限 ----------
r = client.post("/api/admin/login", json={"username": "editor", "password": "editor123"})
ed_access = r.json().get("access_token", "")
r = client.post("/api/admin/login", json={"username": "hr", "password": "hr123"})
hr_access = r.json().get("access_token", "")

# editor 可上传图片
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("t.png", png.getvalue(), "image/png")},
    headers={"Authorization": f"Bearer {ed_access}"},
)
check("editor 可上传图片", r.status_code == 201)

# hr 上传图片 → 403
r = client.post(
    "/api/admin/upload/image",
    files={"file": ("t.png", png.getvalue(), "image/png")},
    headers={"Authorization": f"Bearer {hr_access}"},
)
check("hr 上传图片被拒（403）", r.status_code == 403)

# hr 上传简历 OK
r = client.post(
    "/api/admin/upload/resume",
    files={"file": ("resume.pdf", b"%PDF-1.4 fake", "application/pdf")},
    headers={"Authorization": f"Bearer {hr_access}"},
)
check("hr 可上传简历", r.status_code == 201)

# editor 上传简历 → 403
r = client.post(
    "/api/admin/upload/resume",
    files={"file": ("resume.pdf", b"%PDF-1.4 fake", "application/pdf")},
    headers={"Authorization": f"Bearer {ed_access}"},
)
check("editor 上传简历被拒（403）", r.status_code == 403)

# ---------- 10. 静态文件访问 ----------
r = client.get(img_url)
check("上传图片可通过 /uploads 访问", r.status_code == 200)

print(f"\n=== 冒烟结果：通过 {PASS} 项，失败 {FAIL} 项 ===")
sys.exit(1 if FAIL else 0)
