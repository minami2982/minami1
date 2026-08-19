"""模型公共基类与工具（数据库设计文档 §2.2 公共字段约定）

公共字段：
- id: BIGINT 自增主键
- is_activate: 生命周期开关（true=激活 / false=禁用）
- created_at: 创建人（admin_user.id，可空，FK SET NULL）
- created_date: 创建时间（UTC，DB 默认 now）
- updated_at: 修改人（admin_user.id，可空，FK SET NULL）
- updated_date: 修改时间（ORM onupdate 维护，可空）
"""
from datetime import datetime, timezone

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, declared_attr, mapped_column

from ..database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# 跨方言主键/外键类型：PG 用 BIGINT（BIGSERIAL），SQLite 必须用 INTEGER（rowid 自增）
BigInt = BigInteger().with_variant(Integer, "sqlite")


class AuditMixin(Base):
    """公共审计字段 Mixin（全表统一；必须继承 Base 才能注册模型）"""

    __abstract__ = True

    @declared_attr
    def __tablename__(cls) -> str:  # pragma: no cover - 子类显式声明
        raise NotImplementedError

    id: Mapped[int] = mapped_column(BigInt, primary_key=True, autoincrement=True)

    is_activate: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    # 创建人 / 修改人（操作管理员 ID，可空）
    created_at: Mapped[int | None] = mapped_column(
        BigInt, ForeignKey("admin_user.id", ondelete="SET NULL"), nullable=True
    )
    updated_at: Mapped[int | None] = mapped_column(
        BigInt, ForeignKey("admin_user.id", ondelete="SET NULL"), nullable=True
    )

    # 创建时间 / 修改时间
    created_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, default=None, onupdate=utcnow
    )
