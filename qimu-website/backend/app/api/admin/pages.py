"""管理接口：页面内容（about/brand 板块 + 发展历程 + 荣誉，技术文档 §5.5.8）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...core.permissions import CONTENT_ROLES, ROLE_SUPER_ADMIN
from ...database import get_db
from ...models import AdminUser, Honor, Milestone, PageBlock
from ...schemas.admin import (
    BlockOut,
    BlockUpsert,
    HonorCreate,
    HonorOut,
    HonorUpdate,
    MilestoneCreate,
    MilestoneOut,
    MilestoneUpdate,
)
from ...services.common import delete_image_files
from ..deps import require_role

router = APIRouter(
    prefix="/admin",
    tags=["管理-页面内容"],
    dependencies=[Depends(require_role(*CONTENT_ROLES))],
)

_VALID_PAGES = ("about", "brand")


# ---------- 页面板块 ----------
@router.get("/pages/{key}", response_model=list[BlockOut], summary="页面板块列表（about/brand）")
def get_blocks(key: str, db: Session = Depends(get_db)) -> list[PageBlock]:
    if key not in _VALID_PAGES:
        raise not_found("页面不存在")
    return db.scalars(
        select(PageBlock)
        .where(PageBlock.page == key)
        .order_by(PageBlock.sort_order.asc(), PageBlock.id.asc())
    ).all()


@router.put("/pages/{key}/blocks", response_model=list[BlockOut], summary="整页覆盖提交（板块数组）")
def overwrite_blocks(
    key: str,
    blocks: list[BlockUpsert],
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> list[PageBlock]:
    if key not in _VALID_PAGES:
        raise not_found("页面不存在")
    # 清空该页现有板块
    for old in db.scalars(select(PageBlock).where(PageBlock.page == key)).all():
        db.delete(old)
    db.flush()
    for i, b in enumerate(blocks):
        db.add(
            PageBlock(
                page=key,
                block_key=b.block_key or f"block_{i}",
                title_zh=b.title_zh,
                title_en=b.title_en,
                content_zh=b.content_zh,
                content_en=b.content_en,
                image=b.image,
                sort_order=b.sort_order if b.sort_order is not None else i,
            )
        )
    db.commit()
    return db.scalars(
        select(PageBlock).where(PageBlock.page == key).order_by(PageBlock.sort_order.asc())
    ).all()


@router.put("/pages/{key}/blocks/{block_key}", response_model=BlockOut, summary="更新单个板块")
def update_block(
    key: str,
    block_key: str,
    payload: BlockUpsert,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> PageBlock:
    if key not in _VALID_PAGES:
        raise not_found("页面不存在")
    block = db.scalar(
        select(PageBlock).where(PageBlock.page == key, PageBlock.block_key == block_key)
    )
    if block is None:
        block = PageBlock(page=key, block_key=block_key)
        block.created_at = user.id
        db.add(block)
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "block_key":
            continue
        setattr(block, k, v)
    block.updated_at = user.id
    db.commit()
    db.refresh(block)
    return block


# ---------- 发展历程 ----------
@router.get("/milestones", response_model=list[MilestoneOut], summary="历程节点列表")
def list_milestones(db: Session = Depends(get_db)) -> list[Milestone]:
    return db.scalars(select(Milestone).order_by(Milestone.year.asc(), Milestone.id.asc())).all()


@router.post("/milestones", status_code=201, response_model=MilestoneOut, summary="新增历程节点")
def create_milestone(
    payload: MilestoneCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Milestone:
    item = Milestone(**payload.model_dump())
    item.created_at = user.id
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/milestones/{mid}", response_model=MilestoneOut, summary="编辑历程节点")
def update_milestone(
    mid: int,
    payload: MilestoneUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Milestone:
    item = db.get(Milestone, mid)
    if item is None:
        raise not_found("节点不存在")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    item.updated_at = user.id
    db.commit()
    db.refresh(item)
    return item


@router.delete("/milestones/{mid}", summary="删除历程节点（仅超级管理员）")
def delete_milestone(
    mid: int,
    _: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    item = db.get(Milestone, mid)
    if item is None:
        raise not_found("节点不存在")
    # 硬删除前联动清理配图文件，避免产生孤儿文件（约定：硬删除仅 SA）
    delete_image_files([item.img])
    db.delete(item)
    db.commit()
    return {"message": "节点已删除"}


# ---------- 荣誉 ----------
@router.get("/honors", response_model=list[HonorOut], summary="荣誉列表")
def list_honors(db: Session = Depends(get_db)) -> list[Honor]:
    return db.scalars(select(Honor).order_by(Honor.sort_order.asc(), Honor.id.asc())).all()


@router.post("/honors", status_code=201, response_model=HonorOut, summary="新增荣誉")
def create_honor(
    payload: HonorCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Honor:
    item = Honor(**payload.model_dump())
    item.created_at = user.id
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/honors/{hid}", response_model=HonorOut, summary="编辑荣誉")
def update_honor(
    hid: int,
    payload: HonorUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Honor:
    item = db.get(Honor, hid)
    if item is None:
        raise not_found("荣誉不存在")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    item.updated_at = user.id
    db.commit()
    db.refresh(item)
    return item


@router.delete("/honors/{hid}", summary="删除荣誉（仅超级管理员）")
def delete_honor(
    hid: int,
    _: AdminUser = Depends(require_role(ROLE_SUPER_ADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    item = db.get(Honor, hid)
    if item is None:
        raise not_found("荣誉不存在")
    # 硬删除前联动清理荣誉图文件，避免产生孤儿文件（约定：硬删除仅 SA）
    delete_image_files([item.image])
    db.delete(item)
    db.commit()
    return {"message": "荣誉已删除"}
