"""依赖注入：认证与角色校验（对齐技术文档 §5.9 示例）

- get_current_user: 解析 Bearer Token → AdminUser（校验启用态）
- require_role(*roles): 角色校验（user.role.name 判定，不信任前端）
"""
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from ..core.errors import forbidden, unauthorized
from ..core.security import decode_token
from ..database import get_db
from ..models import AdminUser

_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    cred: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> AdminUser:
    """解析并校验 Access Token，返回当前登录管理员"""
    if cred is None:
        raise unauthorized("未登录", 40100)

    payload = decode_token(cred.credentials, expected_type="access")
    if payload is None or payload.get("sub") is None:
        raise unauthorized("登录已过期，请重新登录", 40100)

    # sub 须为数字；伪造 token 可能携带非数字 sub，解析失败应返回 401 而非 500
    try:
        uid = int(payload["sub"])
    except (ValueError, TypeError):
        raise unauthorized("登录已过期，请重新登录", 40100)

    user = db.get(AdminUser, uid)
    if user is None:
        raise unauthorized("账号不存在", 40100)
    if not user.is_activate:
        raise unauthorized("账号已停用，请联系管理员", 40102)
    return user


def require_role(*roles: str):
    """角色校验：当前用户角色须在允许列表中"""

    def checker(user: AdminUser = Depends(get_current_user)) -> AdminUser:
        role_name = user.role.name if user.role else ""
        if role_name not in roles:
            raise forbidden()
        return user

    return checker
