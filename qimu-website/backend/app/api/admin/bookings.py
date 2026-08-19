"""管理接口：预约管理（技术文档 §5.5.7，SA/HR 查看+标记）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import bad_request, not_found
from ...core.permissions import HR_ROLES
from ...database import get_db
from ...models import AdminUser, Booking
from ...schemas.common import PageResult
from ...schemas.content import BookingOut, StatusUpdate
from ...services.common import parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/bookings", tags=["管理-预约"], dependencies=[Depends(require_role(*HR_ROLES))])

_VALID_STATUS = ("pending", "followed", "converted", "invalid")


@router.get("", response_model=PageResult[BookingOut], summary="预约列表")
def list_bookings(
    page: int = Query(1),
    page_size: int = Query(20),
    status: str | None = Query(None),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[BookingOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Booking)
    if status:
        stmt = stmt.where(Booking.status == status)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Booking.name.like(like), Booking.phone.like(like)))
    stmt = stmt.order_by(Booking.created_date.desc(), Booking.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.put("/{bid}/status", summary="标记预约状态（pending/followed/converted/invalid）")
def set_booking_status(
    bid: int,
    payload: StatusUpdate,
    user: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    booking = db.get(Booking, bid)
    if booking is None:
        raise not_found("预约记录不存在")
    if payload.status not in _VALID_STATUS:
        raise bad_request(f"非法状态：{payload.status}")
    booking.status = payload.status
    booking.updated_at = user.id
    db.commit()
    return {"id": booking.id, "status": booking.status}
