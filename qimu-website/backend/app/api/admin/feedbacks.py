"""管理接口：客户反馈管理（前台联系页提交 → 后台处理）

- GET    /api/admin/feedbacks            列表（分页/状态/关键字）
- PUT    /api/admin/feedbacks/{id}/status 标记处理状态（pending/handled/ignored）
- DELETE /api/admin/feedbacks/{id}       删除反馈记录（默认软删，hard=true 物理删除）
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import bad_request, not_found
from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, Feedback
from ...schemas.common import PageResult
from ...schemas.content import FeedbackOut, StatusUpdate
from ...services.common import parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/feedbacks", tags=["管理-反馈"], dependencies=[Depends(require_role(*CONTENT_ROLES))])

_VALID_STATUS = ("pending", "handled", "ignored")


@router.get("", response_model=PageResult[FeedbackOut], summary="反馈列表")
def list_feedbacks(
    page: int = Query(1),
    page_size: int = Query(20),
    status: str | None = Query(None),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[FeedbackOut]:
    """反馈列表：支持按状态过滤与姓名/联系方式/内容关键字搜索"""
    p, ps = parse_paging(page, page_size)
    stmt = select(Feedback)
    if status:
        stmt = stmt.where(Feedback.status == status)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(
                Feedback.name.like(like),
                Feedback.contact.like(like),
                Feedback.content.like(like),
            )
        )
    stmt = stmt.order_by(Feedback.created_date.desc(), Feedback.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.put("/{fid}/status", summary="标记反馈状态（pending/handled/ignored）")
def set_feedback_status(
    fid: int,
    payload: StatusUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    """处理反馈后标记状态，便于运营追踪"""
    feedback = db.get(Feedback, fid)
    if feedback is None:
        raise not_found("反馈记录不存在")
    if payload.status not in _VALID_STATUS:
        raise bad_request(f"非法状态：{payload.status}")
    feedback.status = payload.status
    feedback.updated_at = user.id
    db.commit()
    return {"id": feedback.id, "status": feedback.status}


@router.delete("/{fid}", summary="删除反馈（默认软删；hard=true 物理删除）")
def delete_feedback(
    fid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    feedback = db.get(Feedback, fid)
    if feedback is None:
        raise not_found("反馈记录不存在")
    if hard:
        db.delete(feedback)
        db.commit()
        return {"message": "反馈已物理删除"}
    feedback.is_activate = False
    feedback.updated_at = user.id
    db.commit()
    return {"message": "反馈已删除"}
