"""管理接口：仪表盘聚合（技术文档 §6.3.4 / PRD §5.16）"""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ...database import get_db
from ...core.permissions import ROLE_SUPER_ADMIN
from ...models import Applicant, Booking, CaseItem, Job, News, Product
from ...schemas.admin import DashboardOut, DashboardStats
from ..deps import require_role

router = APIRouter(
    prefix="/admin/dashboard",
    tags=["管理-仪表盘"],
    # 仪表盘含应聘者/预约等敏感聚合数据，仅超级管理员可访问
    dependencies=[Depends(require_role(ROLE_SUPER_ADMIN))],
)


@router.get("", response_model=DashboardOut, summary="仪表盘聚合")
def dashboard(db: Session = Depends(get_db)) -> DashboardOut:
    stats = DashboardStats(
        product_count=db.scalar(select(func.count()).select_from(Product)) or 0,
        case_count=db.scalar(select(func.count()).select_from(CaseItem)) or 0,
        news_company=db.scalar(
            select(func.count()).select_from(News).where(News.category == "company")
        ) or 0,
        news_industry=db.scalar(
            select(func.count()).select_from(News).where(News.category == "industry")
        ) or 0,
        job_count=db.scalar(select(func.count()).select_from(Job)) or 0,
        booking_count=db.scalar(select(func.count()).select_from(Booking)) or 0,
        applicant_count=db.scalar(select(func.count()).select_from(Applicant)) or 0,
        recent7_updates=0,
    )
    # 近 7 天更新数（各内容表 updated_date 计数）
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    for model in (Product, CaseItem, News, Job):
        stats.recent7_updates += (
            db.scalar(select(func.count()).select_from(model).where(model.updated_date >= week_ago)) or 0
        )

    recent_bookings = db.scalars(
        select(Booking).order_by(Booking.created_date.desc()).limit(5)
    ).all()
    recent_applicants = db.scalars(
        select(Applicant).order_by(Applicant.created_date.desc()).limit(5)
    ).all()

    return DashboardOut(
        stats=stats,
        recent_bookings=[
            {"id": b.id, "name": b.name, "phone": b.phone, "btype": b.btype, "status": b.status,
             "created_date": b.created_date.isoformat()}
            for b in recent_bookings
        ],
        recent_applicants=[
            {"id": a.id, "name": a.name, "job_id": a.job_id, "status": a.status,
             "created_date": a.created_date.isoformat()}
            for a in recent_applicants
        ],
    )
