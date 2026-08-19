"""应用配置（环境变量驱动，对齐开发技术文档 §3.1）"""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # 应用
    APP_NAME: str = "栖木家居官网与后台管理系统"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True

    # 数据库：开发 SQLite / 生产 PostgreSQL（环境变量切换）
    DATABASE_URL: str = "sqlite:///./app.db"

    # JWT（生产环境必须通过环境变量覆盖；DEBUG=False 时默认密钥会被拒绝启动）
    SECRET_KEY: str = "qimu-dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120  # ≤2h（PRD §11.3）
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    TOKEN_TYPE: str = "bearer"

    # 登录限流：连续 5 次失败锁定 15 分钟（PRD §11.3）
    LOGIN_MAX_ATTEMPTS: int = 5
    LOGIN_LOCK_MINUTES: int = 15

    # 文件上传（PRD §5.9 / §11.3）
    UPLOAD_DIR: str = "uploads"
    IMAGE_MAX_MB: int = 2
    RESUME_MAX_MB: int = 10
    MAX_IMAGE_COUNT: int = 9

    # CORS（前端 dev 端口）
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",  # 前台
        "http://localhost:5174",  # 后台
    ]

    # 对象存储预留（PRD §10.2，本期默认本地）
    STORAGE_BACKEND: str = "local"  # local | oss | s3


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    _assert_prod_secret(s)
    return s


# 已知弱密钥（公开可预测，生产必须拒绝）
_WEAK_SECRETS = {
    "qimu-dev-secret-key-change-in-production",
    "qimu-prod-secret-change-me",
    "change-me-to-a-random-secret",
    "please-change-me-64-characters-random-string",
}


def _assert_prod_secret(s: Settings) -> None:
    """生产防线：DEBUG=False 时必须显式设置强 SECRET_KEY。

    默认/示例密钥是公开可预测的，若生产环境忘记覆盖，攻击者可用其伪造任意 JWT
    （提权/越权）。因此生产模式检测到弱密钥时直接拒绝启动：
    - 命中已知弱密钥清单（代码默认值 / 文档示例值）
    - 长度不足 32 字节（openssl rand -hex 32 生成的 64 字符 hex 为标准强度）
    宁可启动失败，也不带病运行。
    """
    if s.DEBUG:
        return
    key = s.SECRET_KEY or ""
    if key in _WEAK_SECRETS or len(key) < 32:
        raise RuntimeError(
            "生产模式 SECRET_KEY 过弱或使用了默认/示例值，请在 .env 中设置强随机密钥 "
            "(openssl rand -hex 32)"
        )


settings = get_settings()
