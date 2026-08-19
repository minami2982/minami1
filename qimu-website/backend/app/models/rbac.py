"""后台管理 RBAC 模型：部门 / 角色 / 后台账号 / 操作日志
依据《栖木家居_数据库设计文档》v1.2 §4.13-4.16
"""
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import AuditMixin, BigInt


class Department(AuditMixin):
    """部门（自引用树，parent_id 上级部门）§4.13"""

    __tablename__ = "department"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    parent_id: Mapped[int | None] = mapped_column(
        BigInt, ForeignKey("department.id", ondelete="SET NULL"), nullable=True
    )

    children: Mapped[list["Department"]] = relationship(back_populates="parent")
    parent: Mapped["Department | None"] = relationship(
        back_populates="children", remote_side="Department.id"
    )


class Role(AuditMixin):
    """角色（super_admin / editor / hr）§4.14"""

    __tablename__ = "role"

    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)

    users: Mapped[list["AdminUser"]] = relationship(
        back_populates="role", foreign_keys="AdminUser.role_id"
    )


class AdminUser(AuditMixin):
    """后台账号（v1.1 重构：role_id 外键 + is_activate 启用态）§4.15"""

    __tablename__ = "admin_user"

    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)  # bcrypt
    name: Mapped[str | None] = mapped_column(String(50), nullable=True)
    nickname: Mapped[str | None] = mapped_column(String(50), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    email: Mapped[str | None] = mapped_column(String(100), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(10), nullable=True)  # male/female/unknown
    position: Mapped[str | None] = mapped_column(String(100), nullable=True)
    department_id: Mapped[int | None] = mapped_column(
        BigInt, ForeignKey("department.id", ondelete="RESTRICT"), nullable=True
    )
    role_id: Mapped[int] = mapped_column(
        BigInt, ForeignKey("role.id", ondelete="RESTRICT"), nullable=False
    )

    role: Mapped["Role"] = relationship(
        back_populates="users", foreign_keys="AdminUser.role_id"
    )
    department: Mapped["Department | None"] = relationship(
        foreign_keys="AdminUser.department_id"
    )

class AdminLog(AuditMixin):
    """操作日志（P2，本期建表预留）§4.16（created_at 复用为操作人）"""

    __tablename__ = "admin_log"

    action: Mapped[str] = mapped_column(String(50), nullable=False)  # create/update/delete/status_change
    target: Mapped[str] = mapped_column(String(255), nullable=False)  # 如 product:12 下架
