"""管理接口：后台账号管理（技术文档 §5.5.11，仅 SA）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import bad_request, conflict, forbidden, not_found
from ...core.models_const import ROLE_SUPER_ADMIN
from ...core.security import hash_password
from ...database import get_db
from ...models import AdminUser, Department, Role
from ...schemas.admin import AdminUserCreate, AdminUserOut, AdminUserUpdate, PasswordReset
from ...schemas.common import PageResult
from ...services.common import parse_paging
from ..deps import get_current_user, require_role

router = APIRouter(
    prefix="/admin/users",
    tags=["管理-账号"],
    dependencies=[Depends(require_role(ROLE_SUPER_ADMIN))],
)


def _out(user: AdminUser) -> AdminUserOut:
    return AdminUserOut(
        id=user.id,
        username=user.username,
        name=user.name,
        nickname=user.nickname,
        phone=user.phone,
        email=user.email,
        gender=user.gender,
        position=user.position,
        department_id=user.department_id,
        role_id=user.role_id,
        role_name=user.role.name if user.role else None,
        department_name=user.department.name if user.department else None,
        is_activate=user.is_activate,
        created_date=user.created_date,
    )


@router.get("", response_model=PageResult[AdminUserOut], summary="账号列表")
def list_users(
    page: int = Query(1),
    page_size: int = Query(20),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[AdminUserOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(AdminUser)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(AdminUser.username.like(like), AdminUser.name.like(like)))
    stmt = stmt.order_by(AdminUser.id.asc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=[_out(r) for r in rows], total=total, page=p, page_size=ps)


@router.post("", status_code=201, response_model=AdminUserOut, summary="新增账号")
def create_user(
    payload: AdminUserCreate,
    user: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> AdminUserOut:
    if db.scalar(select(AdminUser).where(AdminUser.username == payload.username)):
        raise conflict(f"用户名已存在：{payload.username}")
    if db.get(Role, payload.role_id) is None:
        raise not_found("角色不存在")
    if payload.department_id is not None and db.get(Department, payload.department_id) is None:
        raise not_found("部门不存在")

    admin = AdminUser(
        username=payload.username,
        password_hash=hash_password(payload.password),
        name=payload.name,
        nickname=payload.nickname,
        phone=payload.phone,
        email=payload.email,
        gender=payload.gender,
        position=payload.position,
        department_id=payload.department_id,
        role_id=payload.role_id,
        is_activate=payload.is_activate,
    )
    admin.created_at = user.id
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return _out(admin)


@router.put("/{uid}", response_model=AdminUserOut, summary="编辑账号（角色/部门/启用态）")
def update_user(
    uid: int,
    payload: AdminUserUpdate,
    user: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> AdminUserOut:
    target = db.get(AdminUser, uid)
    if target is None:
        raise not_found("账号不存在")
    data = payload.model_dump(exclude_unset=True)

    if data.get("role_id") is not None:
        if db.get(Role, data["role_id"]) is None:
            raise not_found("角色不存在")
        # 不允许把最后一个 super_admin 降级（数据完整保护，§5.5.11）
        if target.role.name == ROLE_SUPER_ADMIN and db.get(Role, data["role_id"]).name != ROLE_SUPER_ADMIN:
            sa_count = db.scalar(
                select(func.count())
                .select_from(AdminUser)
                .join(Role)
                .where(Role.name == ROLE_SUPER_ADMIN, AdminUser.is_activate.is_(True))
            ) or 0
            if sa_count <= 1:
                raise bad_request("系统至少保留一个超级管理员")
    if data.get("department_id") is not None and db.get(Department, data["department_id"]) is None:
        raise not_found("部门不存在")
    if data.get("is_activate") is False and target.id == user.id:
        raise bad_request("不允许停用自己")

    for k, v in data.items():
        setattr(target, k, v)
    target.updated_at = user.id
    db.commit()
    db.refresh(target)
    return _out(target)


@router.put("/{uid}/password", summary="重置密码（SA）")
def reset_password(
    uid: int,
    payload: PasswordReset,
    user: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    target = db.get(AdminUser, uid)
    if target is None:
        raise not_found("账号不存在")
    target.password_hash = hash_password(payload.password)
    target.updated_at = user.id
    db.commit()
    return {"message": "密码已重置"}


@router.delete("/{uid}", summary="停用账号（is_activate=false，不物理删除）")
def deactivate_user(
    uid: int,
    user: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    if uid == user.id:
        raise bad_request("不允许停用自己")
    target = db.get(AdminUser, uid)
    if target is None:
        raise not_found("账号不存在")
    target.is_activate = False
    target.updated_at = user.id
    db.commit()
    return {"message": "账号已停用"}
