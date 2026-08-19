"""后台认证接口：登录 / 刷新 / 登出 / 当前用户（技术文档 §5.3 / §7.1）"""
import time

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.errors import bad_request, too_many, unauthorized
from ...core.rate_limit import login_limiter
from ...core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from ...database import get_db
from ...config import get_settings
from ...models import AdminUser
from ...schemas.auth import LoginRequest, RefreshRequest, TokenResponse, UserBrief
from ..deps import get_current_user

settings = get_settings()

router = APIRouter(prefix="/admin", tags=["认证"])

# 已吊销的 refresh token jti（进程内内存集合；多 worker/多副本下不共享，生产应迁 Redis）。
# 值=该 refresh token 的过期时间戳，用于惰性清理已过期条目，避免无界内存增长。
_revoked_refresh: dict[str, float] = {}


def _revoke(jti: str | None, exp: float | None = None) -> None:
    """将 refresh token 的 jti 加入吊销集合；写入真实过期时间戳便于后续清理"""
    if jti:
        _revoked_refresh[jti] = float(exp) if exp else 0.0


def _is_revoked(jti: str | None) -> bool:
    """判断 jti 是否已吊销；顺带惰性清理已过期的条目（值>0 且已过期）"""
    if not jti:
        return True
    exp = _revoked_refresh.get(jti)
    if exp is None:
        return False
    if exp and time.time() > exp:
        _revoked_refresh.pop(jti, None)
        return False
    return True


def _user_brief(user: AdminUser) -> UserBrief:
    return UserBrief(
        id=user.id,
        username=user.username,
        name=user.name,
        nickname=user.nickname,
        role=user.role.name if user.role else "",
        role_id=user.role_id,
        department_id=user.department_id,
        position=user.position,
    )


@router.post("/login", response_model=TokenResponse, summary="登录（JWT）")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    # 限流检查（同一用户名连续 5 次失败锁定 15 分钟）
    login_limiter.check(payload.username)

    user = db.scalar(select(AdminUser).where(AdminUser.username == payload.username))
    # 防账号枚举 DoS：用户名不存在时直接返回 40101，且不计入锁定次数，
    # 避免攻击者对任意 victim 用户名提交 5 次错误密码即可将其锁定。
    if user is None:
        raise unauthorized("用户名或密码错误", 40101)
    if not verify_password(payload.password, user.password_hash):
        remaining = login_limiter.record_failure(payload.username)
        if remaining == 0:
            raise too_many("登录失败次数过多，账号已锁定 15 分钟")
        raise unauthorized("用户名或密码错误", 40101)
    if not user.is_activate:
        raise unauthorized("账号已停用，请联系管理员", 40102)

    login_limiter.reset(payload.username)
    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        # 过期秒数统一取配置（改 ACCESS_TOKEN_EXPIRE_MINUTES 后自动同步，避免硬编码漂移）
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=_user_brief(user),
    )


@router.post("/refresh", response_model=TokenResponse, summary="刷新令牌（轮换制）")
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)) -> TokenResponse:
    decoded = decode_token(payload.refresh_token, expected_type="refresh")
    if decoded is None or decoded.get("sub") is None:
        raise unauthorized("刷新令牌无效或已过期", 40100)
    if _is_revoked(decoded.get("jti")):
        raise unauthorized("刷新令牌已失效，请重新登录", 40100)

    # sub 须为数字；伪造 token（如默认 SECRET_KEY 被利用）可能携带非数字 sub，
    # 解析失败应返回 401 而非 500。
    try:
        uid = int(decoded["sub"])
    except (ValueError, TypeError):
        raise unauthorized("刷新令牌无效或已过期", 40100)
    user = db.get(AdminUser, uid)
    if user is None or not user.is_activate:
        raise unauthorized("账号不存在或已停用", 40100)

    # 轮换：旧 refresh 立即失效（写入真实过期时间用于惰性清理）
    _revoke(decoded.get("jti"), decoded.get("exp"))
    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=_user_brief(user),
    )


@router.post("/logout", summary="登出（吊销当前 refresh token）")
def logout(
    payload: RefreshRequest,
    user: AdminUser = Depends(get_current_user),
) -> dict:
    decoded = decode_token(payload.refresh_token, expected_type="refresh")
    _revoke(decoded.get("jti") if decoded else None, decoded.get("exp") if decoded else None)
    return {"message": "已退出登录"}


@router.get("/me", response_model=UserBrief, summary="当前用户信息")
def me(user: AdminUser = Depends(get_current_user)) -> UserBrief:
    return _user_brief(user)


@router.get("/roles", summary="角色列表（供账号管理下拉）")
def list_roles(
    user: AdminUser = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    """已登录用户可读取角色目录（用于账号管理页下拉）；本接口不再匿名开放，避免后台面枚举"""
    from ...models import Role

    roles = db.scalars(select(Role).order_by(Role.id)).all()
    return [{"id": r.id, "name": r.name} for r in roles]
