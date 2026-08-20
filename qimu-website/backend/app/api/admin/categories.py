"""管理接口：空间分类 CRUD（技术文档 §5.5.1 / §8.4 删除保护）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import biz_reject, conflict, not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, Category, Product
from ...schemas.common import PageResult
from ...schemas.content import CategoryCreate, CategoryOut, CategoryUpdate
from ...services.common import delete_image_files, parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/categories", tags=["管理-分类"], dependencies=[Depends(require_role(*CONTENT_ROLES))])


@router.get("", response_model=PageResult[CategoryOut], summary="分类列表（含 offline）")
def list_categories(
    page: int = Query(1),
    page_size: int = Query(20),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[CategoryOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Category)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Category.name_zh.like(like), Category.name_en.like(like)))
    stmt = stmt.order_by(Category.sort_order.asc(), Category.id.asc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.post("", status_code=201, response_model=CategoryOut, summary="新增分类")
def create_category(
    payload: CategoryCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Category:
    # name_zh 唯一性校验（trim 后精确匹配生效中分类，防止重复"书房"类脏数据）
    name_zh = (payload.name_zh or "").strip()
    if name_zh:
        dup = db.scalar(
            select(Category).where(
                Category.name_zh == name_zh,
                Category.status == "online",
                Category.is_activate.is_(True),
            )
        )
        if dup:
            raise conflict(f"分类名已存在（中文）：{name_zh}")
    if payload.slug:
        exists = db.scalar(select(Category).where(Category.slug == payload.slug))
        if exists:
            raise conflict(f"slug 已存在：{payload.slug}")
    cat = Category(**payload.model_dump())
    cat.created_at = user.id
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/{cid}", response_model=CategoryOut, summary="编辑分类")
def update_category(
    cid: int,
    payload: CategoryUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Category:
    cat = db.get(Category, cid)
    if cat is None:
        raise not_found("分类不存在")
    data = payload.model_dump(exclude_unset=True)
    # 改名时同样校验唯一性
    new_name_zh = (data.get("name_zh") or "").strip() if "name_zh" in data else None
    if new_name_zh and new_name_zh != (cat.name_zh or "").strip():
        dup = db.scalar(
            select(Category).where(
                Category.name_zh == new_name_zh,
                Category.id != cid,
                Category.status == "online",
                Category.is_activate.is_(True),
            )
        )
        if dup:
            raise conflict(f"分类名已存在（中文）：{new_name_zh}")
    if data.get("slug") and data["slug"] != cat.slug:
        exists = db.scalar(
            select(Category).where(Category.slug == data["slug"], Category.id != cid)
        )
        if exists:
            raise conflict(f"slug 已存在：{data['slug']}")
    for k, v in data.items():
        setattr(cat, k, v)
    cat.updated_at = user.id
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{cid}", summary="删除分类（默认软下架；hard=true 物理删除）")
def delete_category(
    cid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    cat = db.get(Category, cid)
    if cat is None:
        raise not_found("分类不存在")

    if hard:
        # 硬删除仅 super_admin（角色已在 CONTENT_ROLES，此处再校验）
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        # 删除保护：其下仍有产品（含 offline）→ 拒绝（§8.4）
        product_count = db.scalar(
            select(func.count()).select_from(Product).where(Product.category_id == cid)
        ) or 0
        if product_count > 0:
            raise biz_reject(
                f"该空间分类下仍有 {product_count} 个产品，请先处理",
                {"product_count": product_count},
            )
        delete_image_files([cat.img])
        db.delete(cat)
        db.commit()
        return {"message": "分类已物理删除"}

    # 默认软下架
    cat.status = "offline"
    cat.updated_at = user.id
    db.commit()
    return {"message": "分类已下线"}
