"""站点与系统域 Schema：页面板块/发展历程/荣誉/轮播/站点设置/账号/仪表盘"""
from datetime import datetime

from pydantic import BaseModel, Field

from .auth import UserBrief
from .common import ORMModel


# ==================== 页面板块 ====================
class BlockUpsert(BaseModel):
    """单板块更新（技术文档 §5.5.8）"""

    block_key: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None
    image: str | None = None
    sort_order: int | None = None


class BlockOut(ORMModel):
    id: int
    page: str
    block_key: str
    title_zh: str | None
    title_en: str | None
    content_zh: str | None
    content_en: str | None
    image: str | None
    sort_order: int


# ==================== 发展历程 ====================
class MilestoneCreate(BaseModel):
    year: int
    title_zh: str | None = None
    title_en: str | None = None
    desc_zh: str | None = None
    desc_en: str | None = None
    img: str | None = None
    sort_order: int = 0


class MilestoneUpdate(BaseModel):
    year: int | None = None
    title_zh: str | None = None
    title_en: str | None = None
    desc_zh: str | None = None
    desc_en: str | None = None
    img: str | None = None
    sort_order: int | None = None


class MilestoneOut(ORMModel):
    id: int
    year: int
    title_zh: str | None
    title_en: str | None
    desc_zh: str | None
    desc_en: str | None
    img: str | None
    sort_order: int


# ==================== 荣誉 ====================
class HonorCreate(BaseModel):
    name_zh: str | None = None
    name_en: str | None = None
    image: str | None = None
    year: int | None = None
    sort_order: int = 0


class HonorUpdate(BaseModel):
    name_zh: str | None = None
    name_en: str | None = None
    image: str | None = None
    year: int | None = None
    sort_order: int | None = None


class HonorOut(ORMModel):
    id: int
    name_zh: str | None
    name_en: str | None
    image: str | None
    year: int | None
    sort_order: int


# ==================== 首页轮播 ====================
class BannerCreate(BaseModel):
    image: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    sub_zh: str | None = None
    sub_en: str | None = None
    link: str | None = None
    tone: str | None = None
    sort_order: int = 0
    status: str = "online"
    enabled: bool = True
    is_activate: bool = True


class BannerUpdate(BaseModel):
    image: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    sub_zh: str | None = None
    sub_en: str | None = None
    link: str | None = None
    tone: str | None = None
    sort_order: int | None = None
    status: str | None = None
    enabled: bool | None = None
    is_activate: bool | None = None


class BannerOut(ORMModel):
    id: int
    image: str | None
    title_zh: str | None
    title_en: str | None
    sub_zh: str | None
    sub_en: str | None
    link: str | None
    tone: str | None
    sort_order: int
    status: str
    enabled: bool
    is_activate: bool


# ==================== 站点设置 ====================
class SettingItem(BaseModel):
    key: str
    value_zh: str | None = None
    value_en: str | None = None


class SettingsUpdate(BaseModel):
    settings: list[SettingItem]


# ==================== 账号管理 ====================
class AdminUserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_]+$")
    password: str = Field(min_length=8, max_length=100)  # ≥8 位（技术文档 §7.4）
    name: str | None = Field(default=None, max_length=50)
    nickname: str | None = Field(default=None, max_length=50)
    phone: str | None = Field(default=None, max_length=30)
    email: str | None = Field(default=None, max_length=100)
    gender: str | None = Field(default=None, pattern="^(male|female|unknown)$")
    position: str | None = Field(default=None, max_length=100)
    department_id: int | None = None
    role_id: int
    is_activate: bool = True


class AdminUserUpdate(BaseModel):
    name: str | None = None
    nickname: str | None = None
    phone: str | None = None
    email: str | None = None
    gender: str | None = None
    position: str | None = None
    department_id: int | None = None
    role_id: int | None = None
    is_activate: bool | None = None


class PasswordReset(BaseModel):
    password: str = Field(min_length=8, max_length=100)


class AdminUserOut(ORMModel):
    id: int
    username: str
    name: str | None
    nickname: str | None
    phone: str | None
    email: str | None
    gender: str | None
    position: str | None
    department_id: int | None
    role_id: int
    role_name: str | None = None  # 路由填充
    department_name: str | None = None
    is_activate: bool
    created_date: datetime


# ==================== 仪表盘 ====================
class DashboardStats(BaseModel):
    product_count: int
    case_count: int
    news_company: int
    news_industry: int
    job_count: int
    booking_count: int
    applicant_count: int
    recent7_updates: int


class DashboardOut(BaseModel):
    stats: DashboardStats
    recent_bookings: list[dict] = []
    recent_applicants: list[dict] = []
