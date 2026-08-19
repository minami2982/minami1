"""公开接口：首页聚合（技术文档 §5.4.1，一次请求减少首屏串行）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Banner, CaseItem, Category, News, Product, SiteSetting
from ...schemas.common import pick

router = APIRouter(tags=["公开-首页"])


@router.get("/home", summary="首页聚合数据")
def home(
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> dict:
    l = lang if lang in ("zh", "en") else "zh"

    # 轮播（三重可见）
    banners = db.scalars(
        select(Banner)
        .where(Banner.status == "online", Banner.enabled.is_(True), Banner.is_activate.is_(True))
        .order_by(Banner.sort_order.asc(), Banner.id.asc())
    ).all()

    # 站点设置（stats/advantages/区块标题均由此驱动）
    settings_rows = db.scalars(select(SiteSetting).where(SiteSetting.is_activate.is_(True))).all()
    s = {r.key: (r.value_en if l == "en" and r.value_en else r.value_zh) for r in settings_rows}

    # 品牌实力（stat_1..4）
    stats = [
        {"label": s.get(f"stat_{i}_label"), "value": s.get(f"stat_{i}_value")}
        for i in range(1, 5)
    ]
    # 四大优势（adv_1..4）
    advantages = [
        {"title": s.get(f"adv_{i}_title"), "desc": s.get(f"adv_{i}_desc")} for i in range(1, 5)
    ]

    # 分类（全部，首页系列入口）
    categories = db.scalars(
        select(Category)
        .where(Category.status == "online", Category.is_activate.is_(True))
        .order_by(Category.sort_order.asc(), Category.id.asc())
    ).all()

    # 案例（前 3）
    cases = db.scalars(
        select(CaseItem)
        .where(CaseItem.status == "online", CaseItem.is_activate.is_(True))
        .order_by(CaseItem.sort_order.asc(), CaseItem.id.asc())
        .limit(3)
    ).all()

    # 新闻（前 3，时间窗过滤）
    from .news import _visible_news_stmt

    news_rows = db.scalars(_visible_news_stmt().limit(3)).all()

    return {
        "banners": [
            {
                "id": b.id,
                "title": pick(b, "title", l),
                "sub": pick(b, "sub", l),
                "link": b.link,
                "image": b.image,
                "tone": b.tone,
            }
            for b in banners
        ],
        "stats": [st for st in stats if st["label"]],
        "advantages": [a for a in advantages if a["title"]],
        "categories": [
            {
                "id": c.id,
                "name": pick(c, "name", l),
                "slug": c.slug,
                "cover": c.cover,
                "img": c.img,
            }
            for c in categories
        ],
        "cases": [
            {
                "id": c.id,
                "title": pick(c, "title", l),
                "img": c.img,
                "cover": c.cover,
                "summary": pick(c, "summary", l),
            }
            for c in cases
        ],
        "news": [
            {
                "id": n.id,
                "title": pick(n, "title", l),
                "publish_time": n.publish_time.isoformat() if n.publish_time else None,
                "summary": pick(n, "summary", l),
                "category": n.category,
            }
            for n in news_rows
        ],
        "settings": {
            "company_name": s.get("company_name"),
            "phone": s.get("phone"),
            "email": s.get("email"),
            "address": s.get("address"),
            "hero_eyebrow": s.get("hero_eyebrow"),
            "adv_title": s.get("adv_title"),
            "adv_sub": s.get("adv_sub"),
            "series_title": s.get("series_title"),
            "case_title": s.get("case_title"),
            "news_title": s.get("news_title"),
        },
    }
