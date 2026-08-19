"""管理接口：首页轮播图 CRUD（技术文档 §5.5.9，SA/ED）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, Banner
from ...schemas.admin import BannerCreate, BannerOut, BannerUpdate
from ...services.common import delete_image_files
from ..deps import require_role

router = APIRouter(prefix="/admin/banners", tags=["管理-轮播图"], dependencies=[Depends(require_role(*CONTENT_ROLES))])


@router.get("", response_model=list[BannerOut], summary="轮播图列表")
def list_banners(db: Session = Depends(get_db)) -> list[Banner]:
    return db.scalars(select(Banner).order_by(Banner.sort_order.asc(), Banner.id.asc())).all()


@router.post("", status_code=201, response_model=BannerOut, summary="新增轮播图")
def create_banner(
    payload: BannerCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Banner:
    item = Banner(**payload.model_dump())
    item.created_at = user.id
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/{bid}", response_model=BannerOut, summary="编辑轮播图")
def update_banner(
    bid: int,
    payload: BannerUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Banner:
    item = db.get(Banner, bid)
    if item is None:
        raise not_found("轮播图不存在")
    data = payload.model_dump(exclude_unset=True)
    # 图片替换时清理旧文件
    if data.get("image") and data["image"] != item.image:
        delete_image_files([item.image])
    for k, v in data.items():
        setattr(item, k, v)
    item.updated_at = user.id
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{bid}", summary="删除轮播图（默认下线 enabled=false）")
def delete_banner(
    bid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    item = db.get(Banner, bid)
    if item is None:
        raise not_found("轮播图不存在")
    if hard:
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        delete_image_files([item.image])
        db.delete(item)
        db.commit()
        return {"message": "轮播图已物理删除"}
    # 下线优先 enabled=false（保留便于恢复，DB §4.11）
    item.enabled = False
    item.updated_at = user.id
    db.commit()
    return {"message": "轮播图已下线"}
