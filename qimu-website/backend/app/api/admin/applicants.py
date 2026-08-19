"""管理接口：应聘管理（技术文档 §5.5.6 / §7.6 简历仅授权下载）"""
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from ...core.errors import not_found
from ...core.permissions import HR_ROLES
from ...database import get_db
from ...models import AdminUser, Applicant, Job
from ...schemas.common import PageResult
from ...schemas.content import ApplicantOut, StatusUpdate
from ...services.common import parse_paging
from ...storage.base import storage
from ..deps import require_role

router = APIRouter(prefix="/admin/applicants", tags=["管理-应聘"], dependencies=[Depends(require_role(*HR_ROLES))])


@router.get("", response_model=PageResult[ApplicantOut], summary="应聘列表")
def list_applicants(
    page: int = Query(1),
    page_size: int = Query(20),
    job_id: int | None = Query(None),
    type: str | None = Query(None, pattern="^(social|campus)$"),
    status: str | None = Query(None),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[ApplicantOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Applicant).options(joinedload(Applicant.job))
    if job_id:
        stmt = stmt.where(Applicant.job_id == job_id)
    if status:
        stmt = stmt.where(Applicant.status == status)
    if type:
        stmt = stmt.join(Job).where(Job.type == type)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Applicant.name.like(like), Applicant.phone.like(like)))
    stmt = stmt.order_by(Applicant.created_date.desc(), Applicant.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()

    items = [
        ApplicantOut(
            id=r.id,
            job_id=r.job_id,
            job_title=r.job.title_zh if r.job else None,
            name=r.name,
            phone=r.phone,
            email=r.email,
            resume_url=r.resume_url,
            message=r.message,
            source=r.source,
            status=r.status,
            created_date=r.created_date,
        )
        for r in rows
    ]
    return PageResult(items=items, total=total, page=p, page_size=ps)


@router.put("/{aid}/status", summary="标记应聘状态（pending/contacted/hired/rejected）")
def set_applicant_status(
    aid: int,
    payload: StatusUpdate,
    user: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    app = db.get(Applicant, aid)
    if app is None:
        raise not_found("应聘记录不存在")
    if payload.status not in ("pending", "contacted", "hired", "rejected"):
        from ...core.errors import bad_request

        raise bad_request(f"非法状态：{payload.status}")
    app.status = payload.status
    app.updated_at = user.id
    db.commit()
    return {"id": app.id, "status": app.status}


@router.get("/{aid}/resume", summary="下载简历（鉴权，HR 以上）")
def download_resume(
    aid: int,
    _: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> Response:
    app = db.get(Applicant, aid)
    if app is None or not app.resume_url:
        raise not_found("简历不存在")

    # 仅允许本地 /uploads 域内文件
    if not app.resume_url.startswith("/uploads/"):
        from ...core.errors import bad_request

        raise bad_request("简历存储于外部域，无法下载")
    rel = app.resume_url[len("/uploads/"):]
    path = (storage.root / rel).resolve()
    if not path.is_file() or not path.is_relative_to(storage.root):
        raise not_found("简历文件缺失")

    content = path.read_bytes()
    filename = path.name
    from urllib.parse import quote

    return Response(
        content=content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )
