"""管理接口：站点设置（技术文档 §5.5.10，SA/ED）"""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.permissions import CONTENT_ROLES
from ...database import get_db
from ...models import AdminUser, SiteSetting
from ...schemas.admin import SettingsUpdate
from ..deps import require_role

router = APIRouter(prefix="/admin/settings", tags=["管理-站点设置"], dependencies=[Depends(require_role(*CONTENT_ROLES))])


@router.get("", summary="全部设置键值（双语）")
def get_settings(db: Session = Depends(get_db)) -> list[dict]:
    rows = db.scalars(select(SiteSetting).order_by(SiteSetting.key.asc())).all()
    return [
        {"key": r.key, "value_zh": r.value_zh, "value_en": r.value_en, "is_activate": r.is_activate}
        for r in rows
    ]


@router.put("", summary="批量更新设置")
def update_settings(
    payload: SettingsUpdate,
    user: AdminUser = Depends(require_role(*CONTENT_ROLES)),
    db: Session = Depends(get_db),
) -> dict:
    updated = 0
    for item in payload.settings:
        row = db.scalar(select(SiteSetting).where(SiteSetting.key == item.key))
        if row is None:
            row = SiteSetting(key=item.key)
            row.created_at = user.id
            db.add(row)
        if item.value_zh is not None:
            row.value_zh = item.value_zh
        if item.value_en is not None:
            row.value_en = item.value_en
        row.updated_at = user.id
        updated += 1
    db.commit()
    return {"message": f"已更新 {updated} 项设置"}
