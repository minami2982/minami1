"""ORM 模型统一导出（Alembic autogenerate 依赖此处注册全部模型）"""
from .base import AuditMixin, utcnow
from .content import Applicant, Booking, CaseItem, Category, Feedback, Job, News, Product
from .rbac import AdminLog, AdminUser, Department, Role
from .site import Banner, Honor, Milestone, PageBlock, SiteSetting

__all__ = [
    # 业务内容域
    "Category",
    "Product",
    "CaseItem",
    "News",
    "Job",
    "Applicant",
    "Booking",
    "Feedback",
    # 站点与系统域
    "PageBlock",
    "Milestone",
    "Honor",
    "Banner",
    "SiteSetting",
    # RBAC
    "Department",
    "Role",
    "AdminUser",
    "AdminLog",
    # 工具
    "AuditMixin",
    "utcnow",
]
