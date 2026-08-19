"""公开接口：在线预约（技术文档 §5.4.8 / §8.6）"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Booking
from ...schemas.content import BookingCreate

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
