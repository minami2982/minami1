"""管理接口：产品 CRUD（技术文档 §5.5.2 / §8.3 图片联动）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import biz_reject, conflict, not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, Category, Product
from ...schemas.common import PageResult
from ...schemas.content import ProductCreate, ProductOut, ProductUpdate
from ...services.common import delete_image_files, parse_paging, replace_image_files
from ..deps import require_role

router = APIRouter(prefix="/admin/products", tags=["管理-产品"], dependencies=[Depends(require_role(*CONTENT_ROLES))])

_IMAGE_LIMIT = 9  # 产品多图 ≤9 张（PRD §5.9）


@router.get("", response_model=PageResult[ProductOut], summary="产品列表（含全部状态）")
def list_products(
    page: int = Query(1),
    page_size: int = Query(20),
    category_id: int | None = Query(None),
    status: str | None = Query(None, pattern="^(online|offline|draft)$"),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[ProductOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Product)
    if category_id:
        stmt = stmt.where(Product.category_id == category_id)
    if status:
        stmt = stmt.where(Product.status == status)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(Product.name_zh.like(like), Product.name_en.like(like),
                Product.product_no.like(like), Product.series.like(like))
        )
    stmt = stmt.order_by(Product.sort_order.asc(), Product.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


def _validate(payload: ProductCreate | ProductUpdate, db: Session) -> None:
    """公共校验：分类存在 + 图片数量 ≤9"""
    cat_id = getattr(payload, "category_id", None)
    if cat_id is not None:
        if db.get(Category, cat_id) is None:
            raise not_found("所属空间分类不存在")
    if payload.images is not None and len(payload.images) > _IMAGE_LIMIT:
        raise biz_reject(f"产品图片最多 {_IMAGE_LIMIT} 张", {"limit": _IMAGE_LIMIT})


@router.post("", status_code=201, response_model=ProductOut, summary="新增产品")
def create_product(
    payload: ProductCreate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Product:
    _validate(payload, db)
    if payload.product_no:
        exists = db.scalar(select(Product).where(Product.product_no == payload.product_no))
        if exists:
            raise conflict(f"产品编号已存在：{payload.product_no}")
    prod = Product(**payload.model_dump())
    prod.created_at = user.id
    db.add(prod)
    db.commit()
    db.refresh(prod)
    return prod


@router.put("/{pid}", response_model=ProductOut, summary="编辑产品（图片整体替换）")
def update_product(
    pid: int,
    payload: ProductUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> Product:
    prod = db.get(Product, pid)
    if prod is None:
        raise not_found("产品不存在")
    data = payload.model_dump(exclude_unset=True)
    # 图片数量校验
    if data.get("images") is not None and len(data["images"]) > _IMAGE_LIMIT:
        raise biz_reject(f"产品图片最多 {_IMAGE_LIMIT} 张", {"limit": _IMAGE_LIMIT})
    # 分类存在性
    if data.get("category_id") is not None and db.get(Category, data["category_id"]) is None:
        raise not_found("所属空间分类不存在")
    # 编号唯一（排除自身）
    if data.get("product_no") and data["product_no"] != prod.product_no:
        exists = db.scalar(
            select(Product).where(Product.product_no == data["product_no"], Product.id != pid)
        )
        if exists:
            raise conflict(f"产品编号已存在：{data['product_no']}")

    # 图片整体替换：对比删除不再引用的物理文件（§8.3）
    if data.get("images") is not None:
        replace_image_files(prod.images, data["images"])

    for k, v in data.items():
        setattr(prod, k, v)
    prod.updated_at = user.id
    db.commit()
    db.refresh(prod)
    return prod


@router.delete("/{pid}", summary="删除产品（默认软下架；hard=true 物理删除+清图片）")
def delete_product(
    pid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    prod = db.get(Product, pid)
    if prod is None:
        raise not_found("产品不存在")

    if hard:
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        # 物理删除并清理全部图片（§8.3）
        delete_image_files([prod.cover_url, *(prod.images or [])])
        db.delete(prod)
        db.commit()
        return {"message": "产品已物理删除，图片已清理"}

    # 默认软下架
    prod.status = "offline"
    prod.updated_at = user.id
    db.commit()
    return {"message": "产品已下架"}
