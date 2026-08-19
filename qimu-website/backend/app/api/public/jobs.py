"""公开接口：职位列表/详情 + 投递简历（技术文档 §5.4.6 / §5.4.7 / §8.5）"""
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ...core.errors import file_invalid, not_found
from ...database import get_db
from ...models import Applicant, Job
from ...schemas.common import PageResult, pick
from ...schemas.content import ApplyForm, PublicJobDetail, PublicJobListItem
from ...services.common import parse_paging
from ...storage.base import RESUME_ALLOWED, detect_ext, gen_upload_path, storage

router = APIRouter(tags=["公开-招聘"])

_MAX_RESUME = 10 * 1024 * 1024  # 10MB（PRD §11.3）


@router.get("/jobs", response_model=PageResult[PublicJobListItem], summary="职位列表（社会/校园）")
def list_jobs(
    lang: str = Query("zh"),
    type: str | None = Query(None, pattern="^(social|campus)$"),
    page: int = Query(1),
    page_size: int = Query(10),
    db: Session = Depends(get_db),
) -> PageResult[PublicJobListItem]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Job).where(Job.status == "recruiting", Job.is_activate.is_(True))
    if type:
        stmt = stmt.where(Job.type == type)
    stmt = stmt.order_by(Job.sort_order.asc(), Job.id.asc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    l = lang if lang in ("zh", "en") else "zh"
    return PageResult(
        items=[
            PublicJobListItem(
                id=r.id,
                title=pick(r, "title", l),
                dept=r.dept,
                location=r.location,
                created_date=r.created_date,
            )
            for r in rows
        ],
        total=total,
        page=p,
        page_size=ps,
    )


@router.get("/jobs/{jid}", response_model=PublicJobDetail, summary="职位详情")
def get_job(
    jid: int,
    lang: str = Query("zh"),
    db: Session = Depends(get_db),
) -> PublicJobDetail:
    row = db.scalar(select(Job).where(Job.id == jid, Job.is_activate.is_(True)))
    if row is None or row.status != "recruiting":
        raise not_found("职位不存在或已下线")
    l = lang if lang in ("zh", "en") else "zh"
    return PublicJobDetail(
        id=row.id,
        title=pick(row, "title", l),
        dept=row.dept,
        location=row.location,
        created_date=row.created_date,
        duty=pick(row, "duty", l),
        req=pick(row, "req", l),
        img=row.img,
    )


@router.post("/jobs/{jid}/apply", status_code=201, summary="投递简历（multipart，公开）")
def apply_job(
    jid: int,
    name: str = Form(min_length=1, max_length=50),
    phone: str = Form(min_length=1, max_length=30),
    email: str | None = Form(default=None, max_length=100),
    message: str | None = Form(default=None),
    source: str | None = Form(default=None, max_length=50),
    resume: UploadFile | None = File(default=None, description="pdf/doc/docx ≤10MB"),
    db: Session = Depends(get_db),
) -> dict:
    job = db.scalar(select(Job).where(Job.id == jid, Job.is_activate.is_(True)))
    if job is None or job.status != "recruiting":
        raise not_found("职位不存在或已下线")

    # 简历文件（可选）：校验格式与大小
    resume_url = None
    if resume is not None and resume.filename:
        content = resume.file.read()
        if len(content) > _MAX_RESUME:
            raise file_invalid("简历大小超过限制（最大 10MB）")
        try:
            ext = detect_ext(resume.content_type or "", resume.filename, RESUME_ALLOWED)
        except ValueError as exc:
            raise file_invalid(str(exc)) from None
        resume_url = storage.save(content, gen_upload_path("resumes", ext))

    app = Applicant(
        job_id=jid,
        name=name,
        phone=phone,
        email=email,
        resume_url=resume_url,
        message=message,
        source=source,
        status="pending",
    )
    db.add(app)
    db.commit()
    db.refresh(app)
    return {"id": app.id, "message": "投递成功"}
