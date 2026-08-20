"""密码管理接口：自助修改密码 + 忘记密码（邮箱验证，预留）

- PUT    /api/admin/me/password            自助修改密码（原密码校验）
- POST   /api/admin/password/forgot        忘记密码：提交账号邮箱 → 生成重置令牌
- POST   /api/admin/password/reset         用令牌重置密码

说明：
- 当前无邮件服务，forgot 接口生成令牌后【仅返回提示】，不真正发送邮件。
  邮件发送点已用 TODO 标注，接入 SMTP/邮件服务后在此补发即可（令牌内存存储，
  生产多实例应迁 Redis/DB）。
"""
import secrets
import time
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.errors import bad_request, not_found, unauthorized
from ...core.security import hash_password, verify_password
from ...database import get_db
from ...models import AdminUser
from ...schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)
from ..deps import get_current_user

router = APIRouter(prefix="/admin", tags=["认证"])

# 重置令牌存储：token -> {username, expires}（进程内内存；生产多实例应迁 Redis/DB）
_RESET_TOKENS: dict[str, dict] = {}
_RESET_TTL = 30 * 60  # 30 分钟有效


@router.put("/me/password", summary="自助修改密码")
def change_my_password(
    payload: ChangePasswordRequest,
    user: AdminUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """当前登录用户修改自己的密码：必须验证原密码正确"""
    if not verify_password(payload.old_password, user.password_hash):
        raise unauthorized("原密码不正确")
    if payload.old_password == payload.new_password:
        raise bad_request("新密码不能与原密码相同")
    user.password_hash = hash_password(payload.new_password)
    user.updated_at = user.id
    db.commit()
    return {"message": "密码已修改，下次登录请使用新密码"}


@router.post("/password/forgot", summary="忘记密码（生成重置令牌，邮件预留）")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict:
    """校验账号+邮箱匹配后生成重置令牌（当前仅返回提示，不真正发邮件）"""
    user = db.scalar(
        select(AdminUser).where(AdminUser.username == payload.username)
    )
    _lazy_cleanup()
    # 防账号枚举：账号不存在/邮箱不匹配时统一返回相同提示
    if user is None or not user.email or user.email.lower() != payload.email.lower():
        return {"message": "若账号与邮箱匹配，重置链接已生成（当前为预留，未发送邮件）"}

    token = secrets.token_urlsafe(32)
    _RESET_TOKENS[token] = {
        "username": user.username,
        "expires": time.time() + _RESET_TTL,
    }
    # TODO(邮件接入): 调用邮件服务向 user.email 发送重置链接
    #   f"{PUBLIC_ORIGIN}/admin/#/reset-password?token={token}"
    return {"message": "若账号与邮箱匹配，重置链接已生成（当前为预留，未发送邮件）"}


@router.post("/password/reset", summary="用重置令牌设置新密码")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> dict:
    """校验令牌有效（未过期）后重置密码，成功后令牌作废"""
    _lazy_cleanup()
    rec = _RESET_TOKENS.get(payload.token)
    if rec is None:
        raise bad_request("重置令牌无效或已过期，请重新申请")
    if time.time() > rec["expires"]:
        _RESET_TOKENS.pop(payload.token, None)
        raise bad_request("重置令牌已过期，请重新申请")

    user = db.scalar(select(AdminUser).where(AdminUser.username == rec["username"]))
    if user is None:
        _RESET_TOKENS.pop(payload.token, None)
        raise not_found("账号不存在")
    user.password_hash = hash_password(payload.new_password)
    user.updated_at = user.id
    db.commit()
    _RESET_TOKENS.pop(payload.token, None)  # 一次性令牌，用后即焚
    return {"message": "密码已重置，请使用新密码登录"}


def _lazy_cleanup() -> None:
    """惰性清理过期令牌（调用点：forgot/reset 入口）"""
    now = time.time()
    for k in [k for k, v in _RESET_TOKENS.items() if v["expires"] <= now]:
        _RESET_TOKENS.pop(k, None)
