"""公开接口：空间分类 + 产品（技术文档 §5.4.2 / §5.4.3）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Category, Product
from ...schemas.common import PageResult, pick
from ...schemas.content import (
    PublicCategory,
    PublicProductDetail,
    PublicProductListItem,
)
from ...services.common import parse_paging

router = APIRouter(tags=["公开-分类与产品"])


def _normalize_lang(lang: str) -> str:
    return lang if lang in ("zh", "en") else "zh"


@router.get("/categories", response_model=list[PublicCategory], summary="空间分类列表")
def list_categories(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> list[PublicCategory]:
    rows = db.scalars(
        select(Category)
        .where(Category.status == "online", Category.is_activate.is_(True))
        .order_by(Category.sort_order.asc(), Category.id.asc())
    ).all()
    l = _normalize_lang(lang)
    return [
        PublicCategory(
            id=r.id, name=pick(r, "name", l), slug=r.slug, cover=r.cover, img=r.img
        )
        for r in rows
    ]


@router.get("/products", response_model=PageResult[PublicProductListItem], summary="产品列表")
def list_products(
    lang: str = Query("zh"),
    category_id: int | None = Query(None, description="按空间分类筛选"),
    q: str | None = Query(None, description="关键词搜索（中英文名/描述）"),
    min_price: float | None = Query(None, description="价格下限（含），单位元"),
    max_price: float | None = Query(None, description="价格上限（含），单位元"),
    page: int = Query(1),
    page_size: int = Query(12),
    db: Session = Depends(get_db),
) -> PageResult[PublicProductListItem]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Product).where(Product.status == "online", Product.is_activate.is_(True))
    if category_id:
        stmt = stmt.where(Product.category_id == category_id)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(Product.name_zh.like(like), Product.name_en.like(like),
                Product.desc_zh.like(like), Product.desc_en.like(like),
                Product.series.like(like), Product.product_no.like(like))
        )
    # 价格区间筛选：min_price / max_price 同时或单独生效，仅对有价格的产品生效
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    stmt = stmt.order_by(Product.is_top.desc(), Product.sort_order.asc(), Product.id.asc())

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()

    # 预取分类名
    cat_map = {c.id: c for c in db.scalars(select(Category)).all()}
    l = _normalize_lang(lang)
    items = []
    for r in rows:
        cat = cat_map.get(r.category_id)
        items.append(
            PublicProductListItem(
                id=r.id,
                name=pick(r, "name", l),
                cover_url=r.cover_url,
                images=r.images,
                series=r.series,
                product_no=r.product_no,
                category_name=pick(cat, "name", l) if cat else None,
                summary=(pick(r, "desc", l) or "")[:120] or None,
                price=float(r.price) if r.price is not None else None,
                is_top=r.is_top,
            )
        )
    return PageResult(items=items, total=total, page=p, page_size=ps)


@router.get("/products/{pid}", response_model=PublicProductDetail, summary="产品详情")
def get_product(
    pid: int,
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> PublicProductDetail:
    from ...core.errors import not_found

    row = db.scalar(
        select(Product).where(Product.id == pid, Product.is_activate.is_(True))
    )
    if row is None or row.status != "online":
        raise not_found("产品不存在或已下架")

    l = _normalize_lang(lang)
    cat = db.get(Category, row.category_id)
    # 相关推荐（同系列，最多 4 个）
    related_rows = []
    if row.series:
        related_rows = db.scalars(
            select(Product)
            .where(
                Product.series == row.series,
                Product.id != row.id,
                Product.status == "online",
                Product.is_activate.is_(True),
            )
            .order_by(Product.sort_order.asc())
            .limit(4)
        ).all()
    return PublicProductDetail(
        id=row.id,
        name=pick(row, "name", l),
        category={"id": cat.id, "name": pick(cat, "name", l)} if cat else None,
        series=row.series,
        product_no=row.product_no,
        cover_url=row.cover_url,
        images=row.images,
        params=row.params,
        desc=pick(row, "desc", l),
        price=float(row.price) if row.price is not None else None,
        is_top=row.is_top,
        related=[
            {
                "id": rr.id,
                "name": pick(rr, "name", l),
                "cover_url": rr.cover_url,
                "series": rr.series,
            }
            for rr in related_rows
        ],
    )
