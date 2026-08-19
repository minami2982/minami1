"""公开接口：新闻（技术文档 §5.4.5 / §8.2 时间窗过滤）"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...database import get_db
from ...models import News
from ...schemas.common import PageResult, pick
from ...schemas.content import PublicNewsDetail, PublicNewsListItem
from ...services.common import parse_paging

router = APIRouter(tags=["公开-新闻"])


def _as_aware(dt: datetime | None) -> datetime | None:
    """SQLite 读回的时间为 naive（无时区），统一视为 UTC 补时区后再比较"""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _visible_news_stmt(cat: str | None = None):
    """新闻可见规则：is_published=true AND is_activate=true AND 时间窗内（§8.2）"""
    now = datetime.now(timezone.utc)
    stmt = select(News).where(
        News.is_published.is_(True),
        News.is_activate.is_(True),
        News.publish_time <= now,
        or_(News.end_time.is_(None), News.end_time >= now),
    )
    if cat:
        stmt = stmt.where(News.category == cat)
    return stmt.order_by(News.is_top.desc(), News.publish_time.desc(), News.id.desc())


@router.get("/news", response_model=PageResult[PublicNewsListItem], summary="新闻列表（双分类）")
def list_news(
    lang: str = Query("zh"),
    cat: str | None = Query(None, pattern="^(company|industry)$", description="company/industry"),
    page: int = Query(1),
    page_size: int = Query(10),
    db: Session = Depends(get_db),
) -> PageResult[PublicNewsListItem]:
    p, ps = parse_paging(page, page_size)
    stmt = _visible_news_stmt(cat)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    l = lang if lang in ("zh", "en") else "zh"
    return PageResult(
        items=[
            PublicNewsListItem(
                id=r.id,
                category=r.category,
                title=pick(r, "title", l),
                cover_url=r.cover_url,
                summary=pick(r, "summary", l),
                publish_time=r.publish_time,
                is_top=r.is_top,
            )
            for r in rows
        ],
        total=total,
        page=p,
        page_size=ps,
    )


@router.get("/news/{nid}", response_model=PublicNewsDetail, summary="新闻详情")
def get_news(
    nid: int,
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> PublicNewsDetail:
    row = db.scalar(select(News).where(News.id == nid))
    if row is None:
        raise not_found("新闻不存在")
    # 详情同样校验可见性（定时/过期/未发布一律 404）
    now = datetime.now(timezone.utc)
    pub_at = _as_aware(row.publish_time)
    end_at = _as_aware(row.end_time)
    if not (
        row.is_published
        and row.is_activate
        and pub_at is not None
        and pub_at <= now
        and (end_at is None or end_at >= now)
    ):
        raise not_found("新闻不存在或未发布")
    l = lang if lang in ("zh", "en") else "zh"
    return PublicNewsDetail(
        id=row.id,
        category=row.category,
        title=pick(row, "title", l),
        cover_url=row.cover_url,
        summary=pick(row, "summary", l),
        publish_time=row.publish_time,
        is_top=row.is_top,
        source=row.source,
        body=pick(row, "body", l),
    )
