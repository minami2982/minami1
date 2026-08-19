"""公开接口：页面板块 / 发展历程 / 荣誉 / 轮播 / 站点设置（技术文档 §5.4.9）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Banner, Honor, Milestone, PageBlock, SiteSetting
from ...schemas.common import pick
from ...schemas.content import PublicBanner, PublicBlock, PublicHonor, PublicMilestone

router = APIRouter(tags=["公开-页面内容"])


def _lang(lang: str) -> str:
    return lang if lang in ("zh", "en") else "zh"


@router.get("/pages/{key}", summary="页面板块（about/brand）")
def get_page_blocks(
    key: str,
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> list[PublicBlock]:
    l = _lang(lang)
    rows = db.scalars(
        select(PageBlock)
        .where(PageBlock.page == key, PageBlock.is_activate.is_(True))
        .order_by(PageBlock.sort_order.asc(), PageBlock.id.asc())
    ).all()
    return [
        PublicBlock(
            block_key=r.block_key,
            title=pick(r, "title", l),
            content=pick(r, "content", l),
            image=r.image,
        )
        for r in rows
    ]


@router.get("/milestones", response_model=list[PublicMilestone], summary="发展历程节点")
def list_milestones(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> list[PublicMilestone]:
    rows = db.scalars(
        select(Milestone)
        .where(Milestone.is_activate.is_(True))
        .order_by(Milestone.year.asc(), Milestone.sort_order.asc(), Milestone.id.asc())
    ).all()
    l = _lang(lang)
    return [
        PublicMilestone(
            id=r.id, year=r.year, title=pick(r, "title", l), desc=pick(r, "desc", l), img=r.img
        )
        for r in rows
    ]


@router.get("/honors", response_model=list[PublicHonor], summary="荣誉资质列表")
def list_honors(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> list[PublicHonor]:
    rows = db.scalars(
        select(Honor)
        .where(Honor.is_activate.is_(True))
        .order_by(Honor.sort_order.asc(), Honor.id.asc())
    ).all()
    l = _lang(lang)
    return [
        PublicHonor(id=r.id, name=pick(r, "name", l), image=r.image, year=r.year) for r in rows
    ]


@router.get("/banners", response_model=list[PublicBanner], summary="首页轮播图")
def list_banners(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> list[PublicBanner]:
    """三重可见控制：status=online AND enabled=true AND is_activate=true（DB §4.11）"""
    rows = db.scalars(
        select(Banner)
        .where(
            Banner.status == "online",
            Banner.enabled.is_(True),
            Banner.is_activate.is_(True),
        )
        .order_by(Banner.sort_order.asc(), Banner.id.asc())
    ).all()
    l = _lang(lang)
    return [
        PublicBanner(
            id=r.id,
            title=pick(r, "title", l),
            sub=pick(r, "sub", l),
            link=r.link,
            image=r.image,
            tone=r.tone,
        )
        for r in rows
    ]


@router.get("/settings", summary="站点设置键值（联系页/页脚数据源）")
def get_settings(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> dict:
    rows = db.scalars(select(SiteSetting).where(SiteSetting.is_activate.is_(True))).all()
    l = _lang(lang)
    return {r.key: (r.value_en if l == "en" and r.value_en else r.value_zh) for r in rows}
