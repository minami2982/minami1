"""公共业务逻辑：分页、图片清理、删除语义（技术文档 §5.1/§8.3/§8.4）"""
from collections.abc import Iterable

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from ..schemas.common import PageResult
from ..storage.base import storage


def parse_paging(page: int | None, page_size: int | None, default_size: int = 12) -> tuple[int, int]:
    """分页参数规范化：page ≥1，page_size 1-100"""
    p = max(page or 1, 1)
    ps = min(max(page_size or default_size, 1), 100)
    return p, ps


def paginate(db: Session, stmt: Select, page: int, page_size: int) -> PageResult:
    """执行查询并返回统一分页结构"""
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()
    return PageResult(items=items, total=total, page=page, page_size=page_size)


def local_urls(urls: Iterable[str | None] | None) -> list[str]:
    """仅收集本地 /uploads 前缀的图片 URL（外部图不删）"""
    if not urls:
        return []
    return [u for u in urls if u and u.startswith("/uploads")]


def delete_image_files(urls: Iterable[str | None]) -> None:
    """物理删除本地图片文件（幂等；软下架不调用）"""
    for u in local_urls(urls):
        storage.delete(u)


def replace_image_files(old_urls: Iterable[str | None], new_urls: list[str]) -> None:
    """编辑时对比新旧图片列表，删除不再引用的物理文件（技术文档 §8.3）"""
    old_set = set(local_urls(old_urls))
    new_set = set(local_urls(new_urls))
    delete_image_files(old_set - new_set)
