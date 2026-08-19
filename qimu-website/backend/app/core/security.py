"""安全工具：密码哈希（bcrypt）+ JWT 签发/校验（对齐技术文档 §7.1/§7.4）

注意：直接使用 bcrypt 库（passlib 1.7.4 与 bcrypt>=4.1 存在 __about__ 兼容问题）。
"""
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
from jose import JWTError, jwt

from ..config import get_settings

settings = get_settings()

# ---------- 密码 ----------

def hash_password(plain: str, cost: int = 12) -> str:
    """bcrypt 加盐哈希（cost=12，PRD §11.3）"""
    salt = bcrypt.gensalt(rounds=cost)
    return bcrypt.hashpw(plain.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """校验密码；格式异常返回 False 不抛错"""
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except (ValueError, TypeError):
        return False


# ---------- JWT ----------

def _create_token(subject: str, expires_delta: timedelta, token_type: str) -> str:
    payload = {
        "sub": str(subject),
        "exp": datetime.now(timezone.utc) + expires_delta,
        "iat": datetime.now(timezone.utc),
        "jti": uuid.uuid4().hex,
        "type": token_type,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(subject: str | int) -> str:
    """Access Token：有效期 ≤2h（PRD §11.3）"""
    return _create_token(
        str(subject),
        timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "access",
    )


def create_refresh_token(subject: str | int) -> str:
    """Refresh Token：有效期 7 天"""
    return _create_token(
        str(subject),
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        "refresh",
    )


def decode_token(token: str, expected_type: str | None = None) -> dict | None:
    """解码并校验 JWT；无效/过期/类型不符返回 None"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if expected_type and payload.get("type") != expected_type:
            return None
        return payload
    except JWTError:
        return None
