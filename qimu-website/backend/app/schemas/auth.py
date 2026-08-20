"""认证 Schema（技术文档 §5.3）"""
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=100)


class RefreshRequest(BaseModel):
    refresh_token: str


class UserBrief(BaseModel):
    id: int
    username: str
    name: str | None = None
    nickname: str | None = None
    role: str
    role_id: int
    department_id: int | None = None
    position: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserBrief


# ==================== 密码管理 ====================
class ChangePasswordRequest(BaseModel):
    """自助修改密码：需验证原密码"""

    old_password: str = Field(min_length=1, max_length=100)
    new_password: str = Field(min_length=6, max_length=100)


class ForgotPasswordRequest(BaseModel):
    """忘记密码（邮箱找回）：提交账号邮箱生成重置令牌"""

    username: str = Field(min_length=1, max_length=50)
    email: str = Field(min_length=1, max_length=100)


class ResetPasswordRequest(BaseModel):
    """用重置令牌设置新密码"""

    token: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=100)
