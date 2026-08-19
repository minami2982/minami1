"""管理接口：新闻 CRUD（技术文档 §5.5.4，含定时发布/过期下线）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, News
from ...schemas.common import PageResult
from ...schemas.content import NewsCreate, NewsOut, NewsUpdate
from ...services.common import delete_image_files, parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/news", tags=["管理-新闻"], dependencies=[Depends(require_role(*CONTENT_ROLES))])


@router.get("", response_model=PageResult[NewsOut], summary="新闻列表")
def list_news(
    page: int = Query(1),
    page_size: int = Query(20),
    cat: str | None = Query(None, pattern="^(company|industry)$"),
    is_published: bool | None = Query(None),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[NewsOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(News)
    if cat:
        stmt = stmt.where(News.category == cat)
    if is_published is not None:
        stmt = stmt.where(News.is_published.is_(is_published))
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(News.title_zh.like(like), News.title_en.like(like)))
    stmt = stmt.order_by(News.publish_time.desc().nulls_last(), News.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.post("", status_code=201, response_model=NewsOut, summary="新增新闻（publish_time 可定时）")
def create_news(
    payload: NewsCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> News:
    if payload.end_time and payload.publish_time and payload.end_time < payload.publish_time:
        from ...core.errors import biz_reject

        raise biz_reject("截止时间不能早于发布时间")
    item = News(**payload.model_dump())
    item.created_at = user.id
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/{nid}", response_model=NewsOut, summary="编辑新闻")
def update_news(
    nid: int,
    payload: NewsUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> News:
    item = db.get(News, nid)
    if item is None:
        raise not_found("新闻不存在")
    data = payload.model_dump(exclude_unset=True)
    # SQLite 读回为 naive 时间，统一补 UTC 时区后比较
    from datetime import timezone as _tz

    def _aware(dt):
        return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=_tz.utc)

    end_time = _aware(data.get("end_time", item.end_time))
    publish_time = _aware(data.get("publish_time", item.publish_time))
    if end_time and publish_time and end_time < publish_time:
        from ...core.errors import biz_reject

        raise biz_reject("截止时间不能早于发布时间")
    # 替换封面时清理旧图文件，避免旧图成为孤儿文件（仅在真正变更时删除）
    if "cover_url" in data and item.cover_url and data["cover_url"] != item.cover_url:
        delete_image_files([item.cover_url])
    for k, v in data.items():
        setattr(item, k, v)
    item.updated_at = user.id
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{nid}", summary="删除新闻（默认下线：is_published=false）")
def delete_news(
    nid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    item = db.get(News, nid)
    if item is None:
        raise not_found("新闻不存在")
    if hard:
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        delete_image_files([item.cover_url])
        db.delete(item)
        db.commit()
        return {"message": "新闻已物理删除"}
    item.is_published = False  # 软下线（§8.4）
    item.updated_at = user.id
    db.commit()
    return {"message": "新闻已下线"}
