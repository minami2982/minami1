"""存储适配层（PRD §10.2 / 技术文档 §5.6）

- LocalStorage：默认实现，写本地 uploads/ 目录
- OSSStorage：预留（配置 STORAGE_BACKEND=oss 启用）
统一接口：save(内容, 相对路径) → URL；delete(URL)；url(相对路径)
"""
import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Protocol

from ..config import get_settings

settings = get_settings()

_URL_PREFIX = "/uploads"


def _safe_rel_path(rel_path: str) -> str:
    """防路径穿越：规范化并确保位于 uploads 内"""
    norm = Path(rel_path).as_posix()
    if norm.startswith("../") or ".." in norm.split("/"):
        raise ValueError("非法文件路径")
    return norm


class StorageBackend(Protocol):
    def save(self, content: bytes, rel_path: str) -> str: ...
    def delete(self, url: str) -> None: ...
    def url(self, rel_path: str) -> str: ...


class LocalStorage:
    """本地存储：写入 uploads/，对外以 /uploads/... URL 访问"""

    def __init__(self, root: str | Path | None = None):
        self.root = Path(root or settings.UPLOAD_DIR).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def save(self, content: bytes, rel_path: str) -> str:
        rel = _safe_rel_path(rel_path)
        target = (self.root / rel).resolve()
        # 确保目标仍在根目录内（防穿越兜底）
        if not target.is_relative_to(self.root):
            raise ValueError("非法文件路径")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        return self.url(rel)

    def delete(self, url: str) -> None:
        """按 URL 删除物理文件；仅删除本存储域内的文件"""
        prefix = f"{_URL_PREFIX}/"
        if not url or not url.startswith(prefix):
            return
        rel = url[len(prefix):]
        try:
            rel = _safe_rel_path(rel)
        except ValueError:
            return
        target = (self.root / rel).resolve()
        if target.is_relative_to(self.root) and target.is_file():
            try:
                target.unlink()
            except OSError as exc:
                # 删除失败不应中断业务（如 Windows 文件占用/沙箱删除保护），但记录日志便于排查
                import logging

                logging.getLogger(__name__).warning("删除文件失败: %s (%s)", target, exc)
        elif not target.is_relative_to(self.root):
            import logging

            logging.getLogger(__name__).warning("跳过删除（路径越界）: %s", target)

    def url(self, rel_path: str) -> str:
        return f"{_URL_PREFIX}/{_safe_rel_path(rel_path)}"


class OSSStorage:
    """对象存储适配层（预留）：配置 STORAGE_BACKEND=oss 后实现"""

    def __init__(self, *args, **kwargs):  # pragma: no cover - 预留
        raise NotImplementedError("OSSStorage 预留接口，本期使用 LocalStorage")


def get_storage() -> StorageBackend:
    backend = settings.STORAGE_BACKEND
    if backend == "local":
        return LocalStorage()
    # oss/s3 预留
    return OSSStorage()


# 全局单例
storage = get_storage()


def gen_upload_path(category: str, ext: str) -> str:
    """生成存储相对路径：uploads/{category}/{YYYYMMDD}/{uuid}.{ext}（防重名防穿越）"""
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    name = f"{uuid.uuid4().hex}{ext}"
    return f"{category}/{today}/{name}"


# 允许的文件类型映射（MIME → 扩展名白名单；禁止 html/svg/php/可执行文件）
IMAGE_ALLOWED: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
RESUME_ALLOWED: dict[str, str] = {
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}


def detect_ext(mime: str, original_name: str, allowed: dict[str, str]) -> str:
    """MIME + 扩展名双校验，返回安全扩展名（技术文档 §7.5）"""
    ext_by_mime = allowed.get(mime)
    if ext_by_mime is None:
        raise ValueError(f"不支持的文件类型：{mime or '未知'}")

    orig_ext = os.path.splitext(original_name or "")[1].lower()
    allowed_exts = {".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx"}
    if orig_ext not in allowed_exts:
        raise ValueError("文件扩展名不受支持")

    # jpg/jpeg 视为等价；其余须与 MIME 映射一致
    if mime == "image/jpeg":
        if orig_ext not in (".jpg", ".jpeg"):
            raise ValueError("文件类型与扩展名不匹配")
    elif orig_ext != ext_by_mime:
        raise ValueError("文件类型与扩展名不匹配")
    return ext_by_mime
