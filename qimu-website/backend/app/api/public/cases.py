"""公开接口：案例（技术文档 §5.4.4）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...database import get_db
from ...models import CaseItem
from ...schemas.common import PageResult, pick
from ...schemas.content import PublicCaseDetail, PublicCaseListItem
from ...services.common import parse_paging

router = APIRouter(tags=["公开-案例"])


@router.get("/cases", response_model=PageResult[PublicCaseListItem], summary="案例列表")
def list_cases(
    lang: str = Query("zh"),
    page: int = Query(1),
    page_size: int = Query(9),
    db: Session = Depends(get_db),
) -> PageResult[PublicCaseListItem]:
    p, ps = parse_paging(page, page_size)
    stmt = (
        select(CaseItem)
        .where(CaseItem.status == "online", CaseItem.is_activate.is_(True))
        .order_by(CaseItem.sort_order.asc(), CaseItem.id.asc())
    )
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    l = lang if lang in ("zh", "en") else "zh"
    return PageResult(
        items=[
            PublicCaseListItem(
                id=r.id,
                title=pick(r, "title", l),
                img=r.img,
                cover=r.cover,
                summary=pick(r, "summary", l),
                cat=r.cat,
            )
            for r in rows
        ],
        total=total,
        page=p,
        page_size=ps,
    )


@router.get("/cases/{cid}", response_model=PublicCaseDetail, summary="案例详情")
def get_case(
    cid: int,
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> PublicCaseDetail:
    row = db.scalar(
        select(CaseItem).where(CaseItem.id == cid, CaseItem.is_activate.is_(True))
    )
    if row is None or row.status != "online":
        raise not_found("案例不存在或已下线")
    l = lang if lang in ("zh", "en") else "zh"
    return PublicCaseDetail(
        id=row.id,
        title=pick(row, "title", l),
        img=row.img,
        cover=row.cover,
        summary=pick(row, "summary", l),
        cat=row.cat,
        body=pick(row, "body", l),
    )
