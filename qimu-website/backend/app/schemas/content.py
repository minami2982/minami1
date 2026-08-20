"""业务内容域 Schema：分类/产品/案例/新闻/职位/应聘/预约

- 管理接口请求模型：Create 必填 + Update 全可选（整体提交）
- 管理接口响应：双语完整字段（ORMModel from_attributes）
- 公开接口响应：按 lang 回退后的单语字段（由路由组装）
"""
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from .common import ORMModel


# ==================== 空间分类 ====================
class CategoryCreate(BaseModel):
    name_zh: str = Field(min_length=1, max_length=100)
    name_en: str | None = Field(default=None, max_length=100)
    slug: str | None = Field(default=None, max_length=100)
    cover: str = Field(default="#A9744F", max_length=100)  # 色值兜底
    img: str | None = Field(default=None, max_length=255)
    sort_order: int = 0
    status: str = "online"
    is_activate: bool = True


class CategoryUpdate(BaseModel):
    name_zh: str | None = None
    name_en: str | None = None
    slug: str | None = None
    cover: str | None = None
    img: str | None = None
    sort_order: int | None = None
    status: str | None = None
    is_activate: bool | None = None


class CategoryOut(ORMModel):
    id: int
    name_zh: str
    name_en: str | None
    slug: str | None
    cover: str
    img: str | None
    sort_order: int
    status: str
    is_activate: bool


# ==================== 产品 ====================
class ProductParam(BaseModel):
    k: str
    v: str


class ProductCreate(BaseModel):
    category_id: int
    series: str | None = Field(default=None, max_length=50)
    product_no: str | None = Field(default=None, max_length=50)
    name_zh: str = Field(min_length=1, max_length=150)
    name_en: str | None = Field(default=None, max_length=150)
    price: float | None = Field(default=None, ge=0)  # 元，可空，不允许负数
    params: list[ProductParam] | None = None
    desc_zh: str | None = None
    desc_en: str | None = None
    cover_url: str | None = Field(default=None, max_length=255)
    images: list[str] | None = None  # ≤9 张（应用层校验）
    sort_order: int = 0
    status: str = "draft"
    is_top: bool = False


class ProductUpdate(BaseModel):
    category_id: int | None = None
    series: str | None = None
    product_no: str | None = None
    name_zh: str | None = None
    name_en: str | None = None
    price: float | None = Field(default=None, ge=0)  # 元，可空，不允许负数
    params: list[ProductParam] | None = None
    desc_zh: str | None = None
    desc_en: str | None = None
    cover_url: str | None = None
    images: list[str] | None = None
    sort_order: int | None = None
    status: str | None = None
    is_top: bool | None = None


class ProductOut(ORMModel):
    id: int
    category_id: int
    series: str | None
    product_no: str | None
    name_zh: str
    name_en: str | None
    price: float | None
    params: list[ProductParam] | None
    desc_zh: str | None
    desc_en: str | None
    cover_url: str | None
    images: list[str] | None
    sort_order: int
    status: str
    is_top: bool
    is_activate: bool


# ==================== 案例 ====================
class CaseCreate(BaseModel):
    title_zh: str = Field(min_length=1, max_length=150)
    title_en: str | None = Field(default=None, max_length=150)
    cover: str = Field(default="#6B4A35", max_length=100)
    img: str | None = Field(default=None, max_length=255)
    summary_zh: str | None = Field(default=None, max_length=300)
    summary_en: str | None = Field(default=None, max_length=300)
    body_zh: str | None = None
    body_en: str | None = None
    cat: str | None = Field(default=None, max_length=30)
    sort_order: int = 0
    status: str = "online"
    is_activate: bool = True


class CaseUpdate(BaseModel):
    title_zh: str | None = None
    title_en: str | None = None
    cover: str | None = None
    img: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    body_zh: str | None = None
    body_en: str | None = None
    cat: str | None = None
    sort_order: int | None = None
    status: str | None = None
    is_activate: bool | None = None


class CaseOut(ORMModel):
    id: int
    title_zh: str
    title_en: str | None
    cover: str
    img: str | None
    summary_zh: str | None
    summary_en: str | None
    body_zh: str | None
    body_en: str | None
    cat: str | None
    sort_order: int
    status: str
    is_activate: bool


# ==================== 新闻 ====================
class NewsCreate(BaseModel):
    category: str = Field(pattern="^(company|industry)$")
    title_zh: str = Field(min_length=1, max_length=150)
    title_en: str | None = Field(default=None, max_length=150)
    cover_url: str | None = Field(default=None, max_length=255)
    summary_zh: str | None = Field(default=None, max_length=300)
    summary_en: str | None = Field(default=None, max_length=300)
    body_zh: str | None = None
    body_en: str | None = None
    source: str | None = Field(default=None, max_length=100)
    is_published: bool = False
    is_top: bool = False
    publish_time: datetime | None = None
    end_time: datetime | None = None
    is_activate: bool = True


class NewsUpdate(BaseModel):
    category: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    cover_url: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    body_zh: str | None = None
    body_en: str | None = None
    source: str | None = None
    is_published: bool | None = None
    is_top: bool | None = None
    publish_time: datetime | None = None
    end_time: datetime | None = None
    is_activate: bool | None = None


class NewsOut(ORMModel):
    id: int
    category: str
    title_zh: str
    title_en: str | None
    cover_url: str | None
    summary_zh: str | None
    summary_en: str | None
    body_zh: str | None
    body_en: str | None
    source: str | None
    is_published: bool
    is_top: bool
    publish_time: datetime | None
    end_time: datetime | None
    is_activate: bool


# ==================== 职位 ====================
class JobCreate(BaseModel):
    type: str = Field(pattern="^(social|campus)$")
    title_zh: str = Field(min_length=1, max_length=150)
    title_en: str | None = Field(default=None, max_length=150)
    dept: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=100)
    duty_zh: str | None = None
    duty_en: str | None = None
    req_zh: str | None = None
    req_en: str | None = None
    img: str | None = Field(default=None, max_length=255)
    status: str = "recruiting"
    sort_order: int = 0
    is_activate: bool = True


class JobUpdate(BaseModel):
    type: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    dept: str | None = None
    location: str | None = None
    duty_zh: str | None = None
    duty_en: str | None = None
    req_zh: str | None = None
    req_en: str | None = None
    img: str | None = None
    status: str | None = None
    sort_order: int | None = None
    is_activate: bool | None = None


class JobOut(ORMModel):
    id: int
    type: str
    title_zh: str
    title_en: str | None
    dept: str | None
    location: str | None
    duty_zh: str | None
    duty_en: str | None
    req_zh: str | None
    req_en: str | None
    img: str | None
    status: str
    sort_order: int
    is_activate: bool


# ==================== 应聘 / 预约 ====================
class ApplyForm(BaseModel):
    """前台投递简历表单（简历文件走 multipart）"""

    name: str = Field(min_length=1, max_length=50)
    phone: str = Field(min_length=1, max_length=30)
    email: str | None = Field(default=None, max_length=100)
    message: str | None = None
    source: str | None = Field(default=None, max_length=50)


class ApplicantOut(ORMModel):
    id: int
    job_id: int
    job_title: str | None = None  # 路由填充
    name: str
    phone: str
    email: str | None
    resume_url: str | None
    message: str | None
    source: str | None
    status: str
    created_date: datetime


class BookingCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    phone: str = Field(min_length=1, max_length=30)
    email: str | None = Field(default=None, max_length=100)
    btype: str = Field(pattern="^(visit|consult|cooperate)$")
    expect_at: datetime | None = None
    message: str | None = None
    source: str | None = Field(default=None, max_length=50)


class BookingOut(ORMModel):
    id: int
    name: str
    phone: str
    email: str | None
    btype: str
    expect_at: datetime | None
    message: str | None
    source: str | None
    status: str
    created_date: datetime


class StatusUpdate(BaseModel):
    status: str = Field(min_length=1, max_length=20)


# ==================== 客户反馈 ====================
class FeedbackCreate(BaseModel):
    """前台客户反馈提交（公开接口，无需登录）"""

    name: str = Field(min_length=1, max_length=50)
    contact: str = Field(min_length=1, max_length=100)  # 手机号或邮箱
    category: str = Field(
        default="general", pattern="^(general|product|service|suggestion)$"
    )
    content: str = Field(min_length=1, max_length=2000)
    source: str | None = Field(default=None, max_length=50)


class FeedbackOut(ORMModel):
    id: int
    name: str
    contact: str
    category: str
    content: str
    source: str | None
    status: str
    created_date: datetime


# ==================== 公开响应（lang 回退后） ====================
class PublicCategory(BaseModel):
    id: int
    name: str
    slug: str | None
    cover: str
    img: str | None


class PublicProductListItem(BaseModel):
    id: int
    name: str
    cover_url: str | None
    images: list[str] | None
    series: str | None
    product_no: str | None
    category_name: str | None
    summary: str | None
    price: float | None
    is_top: bool


class PublicProductDetail(BaseModel):
    id: int
    name: str
    category: dict[str, Any] | None
    series: str | None
    product_no: str | None
    cover_url: str | None
    images: list[str] | None
    params: list[ProductParam] | None
    desc: str | None
    price: float | None
    is_top: bool
    related: list[dict[str, Any]] = []


class PublicCaseListItem(BaseModel):
    id: int
    title: str
    img: str | None
    cover: str
    summary: str | None
    cat: str | None


class PublicCaseDetail(PublicCaseListItem):
    body: str | None


class PublicNewsListItem(BaseModel):
    id: int
    category: str
    title: str
    cover_url: str | None
    summary: str | None
    publish_time: datetime | None
    is_top: bool


class PublicNewsDetail(PublicNewsListItem):
    source: str | None
    body: str | None


class PublicJobListItem(BaseModel):
    id: int
    title: str
    dept: str | None
    location: str | None
    created_date: datetime


class PublicJobDetail(PublicJobListItem):
    duty: str | None
    req: str | None
    img: str | None


class PublicBlock(BaseModel):
    block_key: str
    title: str | None
    content: str | None
    image: str | None


class PublicMilestone(BaseModel):
    id: int
    year: int
    title: str | None
    desc: str | None
    img: str | None


class PublicHonor(BaseModel):
    id: int
    name: str | None
    image: str | None
    year: int | None


class PublicBanner(BaseModel):
    id: int
    title: str | None
    sub: str | None
    link: str | None
    image: str | None
    tone: str | None
