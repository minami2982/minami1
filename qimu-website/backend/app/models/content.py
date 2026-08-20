"""业务内容域模型：空间分类 / 产品 / 案例 / 新闻 / 职位 / 应聘 / 预约
依据《栖木家居_数据库设计文档》v1.2 §4.1-4.7
"""
from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import BigInt, AuditMixin


class Category(AuditMixin):
    """空间分类（客厅/卧室/餐厅…）§4.1"""

    __tablename__ = "category"

    name_zh: Mapped[str] = mapped_column(String(100), nullable=False)
    name_en: Mapped[str | None] = mapped_column(String(100), nullable=True)
    slug: Mapped[str | None] = mapped_column(String(100), unique=True, nullable=True)
    cover: Mapped[str] = mapped_column(String(100), nullable=False, default="#A9744F")  # 色值兜底
    img: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 自定义封面图 URL
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="online")

    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(AuditMixin):
    """产品主表 §4.2（v1.2 重构：cover_url + images JSON，无 product_image 子表）"""

    __tablename__ = "product"
    __table_args__ = (
        CheckConstraint("status IN ('online','offline','draft')", name="ck_product_status"),
    )

    category_id: Mapped[int] = mapped_column(
        BigInt, ForeignKey("category.id", ondelete="RESTRICT"), nullable=False
    )
    series: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 所属系列（原木/实木…）
    product_no: Mapped[str | None] = mapped_column(String(50), unique=True, nullable=True)  # SKU
    name_zh: Mapped[str] = mapped_column(String(150), nullable=False)
    name_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    # 价格（元，可空）：后台可编辑，前台详情/列表展示（Numeric 兼容 PG/SQLite，decimal 精度 10,2）
    price: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    params: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON, nullable=True)  # [{k,v}]
    desc_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 富文本 HTML
    desc_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_url: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 封面图 URL
    images: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)  # 其它图 URL 数组 ≤9
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="draft")  # online/offline/draft
    is_top: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    category: Mapped["Category"] = relationship(back_populates="products")


class CaseItem(AuditMixin):
    """新案例（物理表 case_item 规避 SQL 保留字；ORM 类名 CaseItem，API /cases）§4.3"""

    __tablename__ = "case_item"

    title_zh: Mapped[str] = mapped_column(String(150), nullable=False)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    cover: Mapped[str] = mapped_column(String(100), nullable=False, default="#6B4A35")  # 色值兜底
    img: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 自定义封面图
    summary_zh: Mapped[str | None] = mapped_column(String(300), nullable=True)
    summary_en: Mapped[str | None] = mapped_column(String(300), nullable=True)
    body_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 富文本
    body_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    cat: Mapped[str | None] = mapped_column(String(30), nullable=True)  # 分类标签（非枚举）
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="online")


class News(AuditMixin):
    """新闻（企业新闻/行业资讯）§4.4（v1.2 重构：is_published+publish_time+end_time）"""

    __tablename__ = "news"
    __table_args__ = (
        CheckConstraint("category IN ('company','industry')", name="ck_news_category"),
    )

    category: Mapped[str] = mapped_column(String(20), nullable=False)  # company/industry
    title_zh: Mapped[str] = mapped_column(String(150), nullable=False)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    cover_url: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 封面图 URL
    summary_zh: Mapped[str | None] = mapped_column(String(300), nullable=True)
    summary_en: Mapped[str | None] = mapped_column(String(300), nullable=True)
    body_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 富文本 HTML
    body_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str | None] = mapped_column(String(100), nullable=True)  # 来源/转载标注
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_top: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)  # 置顶/推荐
    publish_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    end_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Job(AuditMixin):
    """招聘职位 §4.5"""

    __tablename__ = "job"
    __table_args__ = (
        CheckConstraint("type IN ('social','campus')", name="ck_job_type"),
    )

    type: Mapped[str] = mapped_column(String(20), nullable=False)  # social/campus
    title_zh: Mapped[str] = mapped_column(String(150), nullable=False)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    dept: Mapped[str | None] = mapped_column(String(100), nullable=True)
    location: Mapped[str | None] = mapped_column(String(100), nullable=True)
    duty_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 职责（富文本）
    duty_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    req_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 要求（富文本）
    req_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    img: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 职位配图
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="recruiting")
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    applicants: Mapped[list["Applicant"]] = relationship(back_populates="job")


class Applicant(AuditMixin):
    """应聘（简历投递）§4.6"""

    __tablename__ = "applicant"

    job_id: Mapped[int] = mapped_column(
        BigInt, ForeignKey("job.id", ondelete="RESTRICT"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    email: Mapped[str | None] = mapped_column(String(100), nullable=True)
    resume_url: Mapped[str | None] = mapped_column(String(255), nullable=True)  # pdf/doc/docx ≤10MB
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 官网/搜索引擎/转介绍…
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")

    job: Mapped["Job"] = relationship(back_populates="applicants")


class Booking(AuditMixin):
    """在线预约 §4.7"""

    __tablename__ = "booking"

    name: Mapped[str] = mapped_column(String(50), nullable=False)
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    email: Mapped[str | None] = mapped_column(String(100), nullable=True)
    btype: Mapped[str] = mapped_column(String(30), nullable=False)  # visit/consult/cooperate
    expect_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")


class Feedback(AuditMixin):
    """客户反馈/留言（前台联系页提交 → 后台反馈管理；原型「联系我们」扩展需求）§4.8"""

    __tablename__ = "feedback"

    name: Mapped[str] = mapped_column(String(50), nullable=False)  # 客户姓名
    contact: Mapped[str] = mapped_column(String(100), nullable=False)  # 联系方式（手机/邮箱）
    category: Mapped[str] = mapped_column(String(30), nullable=False, default="general")  # general/product/service/suggestion
    content: Mapped[str] = mapped_column(Text, nullable=False)  # 反馈内容
    source: Mapped[str | None] = mapped_column(String(50), nullable=True)  # 来源页/渠道
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")  # pending/handled/ignored
