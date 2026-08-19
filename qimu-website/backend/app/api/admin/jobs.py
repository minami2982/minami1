"""管理接口：职位 CRUD（技术文档 §5.5.5，SA/HR）"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ...core.errors import not_found
from ...core.permissions import HR_ROLES
from ...database import get_db
from ...models import AdminUser, Job
from ...schemas.common import PageResult
from ...schemas.content import JobCreate, JobOut, JobUpdate
from ...services.common import delete_image_files, parse_paging
from ..deps import require_role

router = APIRouter(prefix="/admin/jobs", tags=["管理-职位"], dependencies=[Depends(require_role(*HR_ROLES))])


@router.get("", response_model=PageResult[JobOut], summary="职位列表")
def list_jobs(
    page: int = Query(1),
    page_size: int = Query(20),
    type: str | None = Query(None, pattern="^(social|campus)$"),
    status: str | None = Query(None, pattern="^(recruiting|offline)$"),
    q: str | None = Query(None),
    db: Session = Depends(get_db),
) -> PageResult[JobOut]:
    p, ps = parse_paging(page, page_size)
    stmt = select(Job)
    if type:
        stmt = stmt.where(Job.type == type)
    if status:
        stmt = stmt.where(Job.status == status)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Job.title_zh.like(like), Job.title_en.like(like), Job.dept.like(like)))
    stmt = stmt.order_by(Job.sort_order.asc(), Job.id.desc())
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset((p - 1) * ps).limit(ps)).all()
    return PageResult(items=rows, total=total, page=p, page_size=ps)


@router.post("", status_code=201, response_model=JobOut, summary="新增职位")
def create_job(
    payload: JobCreate,
    user: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> Job:
    job = Job(**payload.model_dump())
    job.created_at = user.id
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.put("/{jid}", response_model=JobOut, summary="编辑职位")
def update_job(
    jid: int,
    payload: JobUpdate,
    user: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> Job:
    job = db.get(Job, jid)
    if job is None:
        raise not_found("职位不存在")
    data = payload.model_dump(exclude_unset=True)
    # 替换配图时清理旧图文件，避免孤儿文件（仅在真正变更时删除）
    if "img" in data and job.img and data["img"] != job.img:
        delete_image_files([job.img])
    for k, v in data.items():
        setattr(job, k, v)
    job.updated_at = user.id
    db.commit()
    db.refresh(job)
    return job


@router.delete("/{jid}", summary="删除职位（默认下线；hard=true 物理删除+清配图）")
def delete_job(
    jid: int,
    hard: bool = Query(False),
    user: AdminUser = Depends(require_role(*HR_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    job = db.get(Job, jid)
    if job is None:
        raise not_found("职位不存在")
    if hard:
        from ...core.models_const import ROLE_SUPER_ADMIN

        if user.role.name != ROLE_SUPER_ADMIN:
            from ...core.errors import forbidden

            raise forbidden("硬删除仅超级管理员可执行")
        delete_image_files([job.img])
        db.delete(job)
        db.commit()
        return {"message": "职位已物理删除"}
    job.status = "offline"
    job.updated_at = user.id
    db.commit()
    return {"message": "职位已下线"}
