"""通用 Schema：分页响应、语言参数、双语回退工具（技术文档 §5.1/§8.7）"""
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class PageResult(BaseModel, Generic[T]):
    """统一分页响应：{ items, total, page, page_size }"""

    items: list[T]
    total: int
    page: int
    page_size: int


class ORMModel(BaseModel):
    """ORM 序列化基类"""

    model_config = ConfigDict(from_attributes=True)


def pick(row: object, field: str, lang: str) -> str | None:
    """双语回退：优先请求语言，缺失回退另一语言（保证前台无空白）"""
    zh = getattr(row, f"{field}_zh", None)
    en = getattr(row, f"{field}_en", None)
    if lang == "en":
        return en or zh
    return zh or en
