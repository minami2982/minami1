"""角色权限常量表（对齐技术文档 §7.3 / PRD §9 权限矩阵）

ROLE_MODULES：角色 → 可访问的后台模块键。
路由层仍通过 Depends(require_role(...)) 显式声明，本表用于菜单过滤与校验辅助。
"""
from .models_const import ROLE_SUPER_ADMIN, ROLE_EDITOR, ROLE_HR

ROLE_MODULES: dict[str, list[str]] = {
    ROLE_SUPER_ADMIN: ["products", "cases", "news", "pages", "jobs", "applicants", "bookings", "users", "roles"],
    ROLE_EDITOR: ["products", "cases", "news", "pages"],
    ROLE_HR: ["jobs", "applicants", "bookings"],
}

# 接口级角色声明使用以下常量（require_role 参数）
ALL_ROLES = (ROLE_SUPER_ADMIN, ROLE_EDITOR, ROLE_HR)
CONTENT_ROLES = (ROLE_SUPER_ADMIN, ROLE_EDITOR)  # 产品/案例/新闻/页面
HR_ROLES = (ROLE_SUPER_ADMIN, ROLE_HR)  # 职位/应聘/预约
ADMIN_ONLY = (ROLE_SUPER_ADMIN,)  # 账号管理
