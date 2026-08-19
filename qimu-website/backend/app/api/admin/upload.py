"""文件上传接口（技术文档 §5.6 / §7.5）

- POST /api/admin/upload/image   图片：jpg/jpeg/png/webp ≤2MB（SA/ED）
- POST /api/admin/upload/resume  简历：pdf/doc/docx ≤10MB（SA/HR）
后台页面先传文件拿 URL，再随业务表单提交。
"""
import io

from fastapi import APIRouter, Depends, File, UploadFile
from PIL import Image

from ...core.errors import file_invalid
from ...core.permissions import CONTENT_ROLES, HR_ROLES
from ...models import AdminUser
from ...storage.base import (
    IMAGE_ALLOWED,
    RESUME_ALLOWED,
    detect_ext,
    gen_upload_path,
    storage,
)
from ..deps import require_role

router = APIRouter(prefix="/admin/upload", tags=["文件上传"])

_MAX_IMAGE = 2 * 1024 * 1024  # 2MB
_MAX_RESUME = 10 * 1024 * 1024  # 10MB


def _validate_image(content: bytes, mime: str, original_name: str) -> str:
    """图片双重校验：MIME+扩展名 + Pillow 真实类型"""
    if len(content) > _MAX_IMAGE:
        raise file_invalid("图片大小超过限制（最大 2MB）")
    ext = detect_ext(mime, original_name, IMAGE_ALLOWED)
    try:
        img = Image.open(io.BytesIO(content))
        img.verify()  # 校验文件真实性，防止伪装扩展名
    except Exception:
        raise file_invalid("图片文件已损坏或不是有效图片") from None
    return ext


@router.post("/image", status_code=201, summary="上传图片（≤2MB，jpg/png/webp）")
def upload_image(
    file: UploadFile = File(...),
    _: AdminUser = Depends(require_role(*CONTENT_ROLES)),
) -> dict:
    try:
        content = file.file.read()
        try:
            ext = _validate_image(content, file.content_type or "", file.filename or "")
        except ValueError as exc:
            raise file_invalid(str(exc)) from None

        rel_path = gen_upload_path("images", ext)
        url = storage.save(content, rel_path)
        return {"url": url}
    finally:
        # 显式释放句柄（Windows 下避免删除被占用文件失败）
        file.file.close()


@router.post("/resume", status_code=201, summary="上传简历（≤10MB，pdf/doc/docx）")
def upload_resume(
    file: UploadFile = File(...),
    _: AdminUser = Depends(require_role(*HR_ROLES)),
) -> dict:
    try:
        content = file.file.read()
        if len(content) > _MAX_RESUME:
            raise file_invalid("简历大小超过限制（最大 10MB）")
        try:
            ext = detect_ext(file.content_type or "", file.filename or "", RESUME_ALLOWED)
        except ValueError as exc:
            raise file_invalid(str(exc)) from None

        rel_path = gen_upload_path("resumes", ext)
        url = storage.save(content, rel_path)
        return {"url": url}
    finally:
        file.file.close()
