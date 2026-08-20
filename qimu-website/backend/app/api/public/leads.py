"""公开接口：在线预约 + 客户反馈（技术文档 §5.4.8 / §8.6）"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Booking, Feedback
from ...schemas.content import BookingCreate, FeedbackCreate

router = APIRouter(tags=["公开-预约"])


@router.post("/booking", status_code=201, summary="提交在线预约（公开）")
def create_booking(payload: BookingCreate, db: Session = Depends(get_db)) -> dict:
    booking = Booking(
        name=payload.name,
        phone=payload.phone,
        email=payload.email,
        btype=payload.btype,
        expect_at=payload.expect_at,
        message=payload.message,
        source=payload.source,
        status="pending",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return {"id": booking.id, "message": "预约成功，我们会尽快与您联系"}


@router.post("/feedback", status_code=201, summary="提交客户反馈（公开）")
def create_feedback(payload: FeedbackCreate, db: Session = Depends(get_db)) -> dict:
    """前台联系页反馈表单 → 写入 feedback 表，后台反馈管理页实时可见"""
    feedback = Feedback(
        name=payload.name,
        contact=payload.contact,
        category=payload.category,
        content=payload.content,
        source=payload.source,
        status="pending",
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return {"id": feedback.id, "message": "反馈已收到，我们会尽快处理"}
