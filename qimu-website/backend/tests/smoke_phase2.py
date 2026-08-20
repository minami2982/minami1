"""Phase 2 冒烟测试：业务接口 + 关键逻辑 + 权限矩阵

运行：python tests/smoke_phase2.py
覆盖：公开读取 / 双语回退 / 新闻时间窗 / CRUD / 软下架 / 删除保护 / 图片清理 / 权限矩阵
"""
import io
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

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


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def png_bytes(color: str = "#6B4A35") -> bytes:
    b = io.BytesIO()
    Image.new("RGB", (8, 8), color).save(b, format="PNG")
    return b.getvalue()


SA = login("admin", "admin123")
ED = login("editor", "editor123")
HR = login("hr", "hr123")

_UNIQ = int(time.time())

print("== 1. 公开接口 ==")
r = client.get("/api/home")
check("首页聚合 7 个区块", r.status_code == 200 and len(r.json()) == 7)
r = client.get("/api/categories")
check("分类列表", r.status_code == 200 and len(r.json()) >= 3)
r = client.get("/api/products?page=1&page_size=5")
check("产品列表分页", r.status_code == 200 and r.json()["total"] >= 4)
pid = r.json()["items"][0]["id"]
r = client.get(f"/api/products/{pid}")
check("产品详情", r.status_code == 200 and r.json()["name"])
r = client.get("/api/cases")
check("案例列表", r.status_code == 200 and r.json()["total"] >= 2)
r = client.get("/api/news?cat=company")
check("企业新闻列表", r.status_code == 200 and r.json()["total"] >= 2)
r = client.get("/api/jobs?type=campus")
check("校园职位列表", r.status_code == 200 and r.json()["total"] >= 2)
r = client.get("/api/banners")
check("轮播图", r.status_code == 200 and len(r.json()) == 3)
r = client.get("/api/pages/about")
check("关于栖木板块", r.status_code == 200 and any(b["block_key"] == "company_intro" for b in r.json()))
r = client.get("/api/milestones")
check("发展历程", r.status_code == 200 and len(r.json()) >= 4)
r = client.get("/api/honors")
check("荣誉列表", r.status_code == 200 and len(r.json()) >= 3)
r = client.get("/api/settings")
check("站点设置", r.status_code == 200 and r.json().get("company_name") == "栖木家居")

print("== 2. 双语回退 ==")
r_zh = client.get("/api/products?lang=zh")
r_en = client.get("/api/products?lang=en")
zh_name = r_zh.json()["items"][0]["name"]
en_name = r_en.json()["items"][0]["name"]
check("en 有值时切换", en_name == "Cloud Sofa" and zh_name == "云影沙发", f"[{zh_name}/{en_name}]")
# 创建一个 en 缺失的分类验证回退（分类名唯一性校验存在，须用唯一名避免与种子"书房"冲突）
r = client.post("/api/admin/categories", json={
    "name_zh": f"书房{_UNIQ}", "slug": f"study-room-{_UNIQ}", "cover": "#A9744F", "status": "online"
}, headers=auth(ED))
check("创建分类（仅中文）", r.status_code == 201)
r_en_cat = client.get("/api/categories?lang=en")
en_book = [c for c in r_en_cat.json() if c["slug"] == f"study-room-{_UNIQ}"]
check("en 缺失回退 zh", bool(en_book) and en_book[0]["name"] == f"书房{_UNIQ}")

print("== 3. 新闻时间窗 ==")
r = client.get("/api/news?cat=company")
titles = [n["title"] for n in r.json()["items"]]
check("定时发布（明天）新闻不可见", not any("定时" in t for t in titles), f"{len(titles)} 条")

print("== 4. 管理 CRUD ==")
# 分类软删 → 前台不可见
cat_id = r.json() and client.get("/api/categories").json()[0]["id"]
r = client.delete(f"/api/admin/categories/{cat_id}", headers=auth(ED))
check("分类软下架", r.status_code == 200)
r = client.get("/api/categories")
check("软删后前台不可见", all(c["id"] != cat_id for c in r.json()))
# 恢复分类
r = client.put(f"/api/admin/categories/{cat_id}", json={"status": "online"}, headers=auth(ED))
check("分类恢复上线", r.status_code == 200)

# 产品创建 + 编号唯一冲突
r = client.post("/api/admin/products", json={
    "category_id": cat_id, "series": "测试", "product_no": f"QM-TEST-{_UNIQ}",
    "name_zh": "测试产品", "status": "online"
}, headers=auth(ED))
check("创建产品", r.status_code == 201)
new_pid = r.json()["id"]
r = client.post("/api/admin/products", json={
    "category_id": cat_id, "product_no": f"QM-TEST-{_UNIQ}", "name_zh": "重复编号", "status": "draft"
}, headers=auth(ED))
check("产品编号重复 → 409", r.status_code == 409)

# 产品多图：上传 2 张 → 编辑替换为 1 张 → 校验旧图删除
img_urls = []
for i, color in enumerate(["#111111", "#222222"]):
    r = client.post("/api/admin/upload/image", files={"file": (f"p{i}.png", png_bytes(color), "image/png")},
                    headers=auth(ED))
    img_urls.append(r.json()["url"])
r = client.put(f"/api/admin/products/{new_pid}", json={"images": img_urls}, headers=auth(ED))
check("产品设置 2 图", r.status_code == 200)
from pathlib import Path as _P
p1 = _P(".").resolve() / "uploads" / "images" / img_urls[0].split("/images/")[1]
check("图片物理文件存在", p1.exists())
r = client.put(f"/api/admin/products/{new_pid}", json={"images": [img_urls[1]]}, headers=auth(ED))
check("编辑替换为 1 图", r.status_code == 200)
check("旧图物理文件已清理", not p1.exists())

# 产品软删 → 前台 404
r = client.delete(f"/api/admin/products/{new_pid}", headers=auth(ED))
check("产品软下架", r.status_code == 200)
r = client.get(f"/api/products/{new_pid}")
check("下架产品前台 404", r.status_code == 404)

# 硬删除保护：分类下有产品 → 拒绝
r = client.delete(f"/api/admin/categories/{cat_id}?hard=true", headers=auth(SA))
check("分类硬删除保护（有产品拒绝）", r.status_code == 400)

print("== 5. 应聘/预约流程 ==")
# 前台投递简历
job_id = client.get("/api/jobs?type=social").json()["items"][0]["id"]
r = client.post(
    f"/api/jobs/{job_id}/apply",
    data={"name": "测试应聘", "phone": "13800000000", "email": "t@x.com", "source": "官网"},
    files={"resume": ("r.pdf", b"%PDF-1.4 fake", "application/pdf")},
)
check("前台投递简历", r.status_code == 201)
applicant_id = r.json()["id"]
r = client.get("/api/admin/applicants", headers=auth(HR))
check("HR 查看应聘列表", r.status_code == 200 and r.json()["total"] >= 1)
r = client.get(f"/api/admin/applicants/{applicant_id}/resume", headers=auth(HR))
check("简历下载（鉴权）", r.status_code == 200 and r.content.startswith(b"%PDF"))
r = client.put(f"/api/admin/applicants/{applicant_id}/status", json={"status": "contacted"}, headers=auth(HR))
check("应聘状态标记", r.status_code == 200 and r.json()["status"] == "contacted")
r = client.get(f"/api/admin/applicants/{applicant_id}/resume", headers=auth(ED))
check("editor 下载简历被拒（403）", r.status_code == 403)

# 前台预约 + HR 标记
r = client.post("/api/booking", json={"name": "测试预约", "phone": "13900000000", "btype": "visit", "source": "官网"})
check("前台提交预约", r.status_code == 201)
bid = r.json()["id"]
r = client.put(f"/api/admin/bookings/{bid}/status", json={"status": "followed"}, headers=auth(HR))
check("预约状态标记", r.status_code == 200 and r.json()["status"] == "followed")

print("== 6. 权限矩阵 ==")
checks = [
    ("editor 访问职位列表", "get", "/api/admin/jobs", ED, 403),
    ("editor 访问应聘列表", "get", "/api/admin/applicants", ED, 403),
    ("editor 访问账号列表", "get", "/api/admin/users", ED, 403),
    ("hr 访问产品列表", "get", "/api/admin/products", HR, 403),
    ("hr 访问分类列表", "get", "/api/admin/categories", HR, 403),
    ("hr 访问新闻列表", "get", "/api/admin/news", HR, 403),
    ("hr 访问页面板块", "get", "/api/admin/pages/about", HR, 403),
    ("hr 访问站点设置", "get", "/api/admin/settings", HR, 403),
    ("hr 访问账号列表", "get", "/api/admin/users", HR, 403),
    ("editor 硬删除分类", "delete", f"/api/admin/categories/{cat_id}?hard=true", ED, 403),
]
for name, method, path, token, expected in checks:
    r = client.request(method, path, headers=auth(token))
    check(name, r.status_code == expected, f"→ {r.status_code}")

print("== 7. 账号管理（SA） ==")
test_username = f"test_editor_{_UNIQ}"
r = client.post("/api/admin/users", json={
    "username": test_username, "password": "temp123456", "name": "测试编辑",
    "role_id": 2, "is_activate": True
}, headers=auth(SA))
check("SA 新增账号", r.status_code == 201)
uid = r.json()["id"]
r = client.post("/api/admin/users", json={"username": test_username, "password": "x12345678", "role_id": 2},
                headers=auth(SA))
check("用户名重复 → 409", r.status_code == 409)
r = client.put(f"/api/admin/users/{uid}/password", json={"password": "newpass123"}, headers=auth(SA))
check("重置密码", r.status_code == 200)
r = client.post("/api/admin/login", json={"username": test_username, "password": "newpass123"})
check("新密码可登录", r.status_code == 200)
r = client.delete(f"/api/admin/users/{uid}", headers=auth(SA))
check("停用账号", r.status_code == 200)
r = client.post("/api/admin/login", json={"username": test_username, "password": "newpass123"})
check("停用后不可登录", r.status_code == 401)
# 不允许停用自己
r = client.delete("/api/admin/users/1", headers=auth(SA))
check("不允许停用自己", r.status_code == 400)

print("== 8. 页面/轮播/设置/仪表盘 ==")
# 仪表盘含应聘者/预约等敏感聚合数据，仅超级管理员可访问（权限收紧：原为任意登录用户）
r = client.get("/api/admin/dashboard", headers=auth(SA))
check("仪表盘", r.status_code == 200 and r.json()["stats"]["product_count"] >= 4)
r = client.put("/api/admin/pages/about/blocks/company_intro",
               json={"content_zh": "<p>更新后的关于栖木</p>"}, headers=auth(ED))
check("更新页面板块", r.status_code == 200)
r = client.get("/api/pages/about")
check("前台读取更新", any(b["content"] == "<p>更新后的关于栖木</p>" for b in r.json()))
r = client.put("/api/admin/settings", json={"settings": [{"key": "icp", "value_zh": "京ICP备00000000号"}]},
               headers=auth(ED))
check("更新站点设置", r.status_code == 200)
r = client.get("/api/settings")
check("前台读取设置", r.json().get("icp") == "京ICP备00000000号")
r = client.post("/api/admin/banners", json={
    "title_zh": "测试轮播", "tone": "linear-gradient(135deg,#4A3225,#6B4A35)", "enabled": True
}, headers=auth(ED))
check("新增轮播图", r.status_code == 201)
banner_id = r.json()["id"]
r = client.get("/api/banners")
check("前台可见新轮播", any(b["id"] == banner_id for b in r.json()))
r = client.delete(f"/api/admin/banners/{banner_id}", headers=auth(ED))
check("轮播下线", r.status_code == 200)
r = client.get("/api/banners")
check("下线后前台不可见", all(b["id"] != banner_id for b in r.json()))

print(f"\n=== 冒烟结果：通过 {PASS} 项，失败 {FAIL} 项 ===")
sys.exit(1 if FAIL else 0)
