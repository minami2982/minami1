"""站点与系统域模型：页面板块 / 发展历程 / 荣誉 / 轮播 / 站点设置
依据《栖木家居_数据库设计文档》v1.2 §4.8-4.12
"""
from typing import Any

from sqlalchemy import Boolean, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .base import AuditMixin


class PageBlock(AuditMixin):
    """通用页面板块（关于栖木/品牌介绍）§4.8"""

    __tablename__ = "page_block"
    __table_args__ = (UniqueConstraint("page", "block_key", name="uq_page_block"),)

    page: Mapped[str] = mapped_column(String(30), nullable=False)  # about / brand
    block_key: Mapped[str] = mapped_column(String(50), nullable=False)  # company_intro / culture…
    title_zh: Mapped[str | None] = mapped_column(String(150), nullable=True)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    content_zh: Mapped[str | None] = mapped_column(Text, nullable=True)  # 富文本
    content_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    image: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Milestone(AuditMixin):
    """发展历程节点 §4.9"""

    __tablename__ = "milestone"

    year: Mapped[int] = mapped_column(Integer, nullable=False)
    title_zh: Mapped[str | None] = mapped_column(String(150), nullable=True)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    desc_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    desc_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    img: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 节点配图
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Honor(AuditMixin):
    """荣誉资质 §4.10"""

    __tablename__ = "honor"

    name_zh: Mapped[str | None] = mapped_column(String(150), nullable=True)
    name_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    image: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 荣誉图（图片墙）
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class Banner(AuditMixin):
    """首页轮播图 §4.11（三重可见控制：status + enabled + is_activate）"""

    __tablename__ = "banner"

    image: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 轮播背景图（可选）
    title_zh: Mapped[str | None] = mapped_column(String(150), nullable=True)
    title_en: Mapped[str | None] = mapped_column(String(150), nullable=True)
    sub_zh: Mapped[str | None] = mapped_column(String(200), nullable=True)
    sub_en: Mapped[str | None] = mapped_column(String(200), nullable=True)
    link: Mapped[str | None] = mapped_column(String(255), nullable=True)  # 查看详情跳转
    tone: Mapped[str | None] = mapped_column(String(100), nullable=True)  # 渐变/色值
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="online")
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)  # 是否参与轮播


class SiteSetting(AuditMixin):
    """站点设置（键值对）§4.12"""

    __tablename__ = "site_setting"

    key: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    value_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    value_en: Mapped[str | None] = mapped_column(Text, nullable=True)
