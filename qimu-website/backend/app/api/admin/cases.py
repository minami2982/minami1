"""管理接口：案例 CRUD（技术文档 §5.5.3）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, CaseItem
from ...schemas.common import PageResult
from ...schemas.content import CaseCreate, CaseOut, CaseUpdate
from ...services.common import delete_image_files, parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/cases", tags=["管理-案例"], dependencies=[Depends(require_role(*CONTENT_ROLES))])


@router.get("", response_model=PageResult[CaseOut], summary="案例列表")
def list_cases(
    page: int = Query(1),
    page_size: int = Query(20),
    status: str | None = Query(None, pattern="^(online|offline)$"),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[CaseOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(CaseItem)
    if status:
        stmt = stmt.where(CaseItem.status == status)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(CaseItem.title_zh.like(like), CaseItem.title_en.like(like)))
    stmt = stmt.order_by(CaseItem.sort_order.asc(), CaseItem.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.post("", status_code=201, response_model=CaseOut, summary="新增案例")
def create_case(
    payload: CaseCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> CaseItem:
    item = CaseItem(**payload.model_dump())
    item.created_at = user.id
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/{cid}", response_model=CaseOut, summary="编辑案例")
def update_case(
    cid: int,
    payload: CaseUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> CaseItem:
    item = db.get(CaseItem, cid)
    if item is None:
        raise not_found("案例不存在")
    data = payload.model_dump(exclude_unset=True)
    # 替换封面时清理旧图文件，避免孤儿文件（仅在真正变更时删除）
    if "img" in data and item.img and data["img"] != item.img:
        delete_image_files([item.img])
    for k, v in data.items():
        setattr(item, k, v)
    item.updated_at = user.id
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{cid}", summary="删除案例（默认软下架；hard=true 物理删除+清封面）")
def delete_case(
    cid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    item = db.get(CaseItem, cid)
    if item is None:
        raise not_found("案例不存在")
    if hard:
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        delete_image_files([item.img])
        db.delete(item)
        db.commit()
        return {"message": "案例已物理删除"}
    item.status = "offline"
    item.updated_at = user.id
    db.commit()
    return {"message": "案例已下线"}
