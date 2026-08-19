"""业务异常与统一错误响应（对齐技术文档 §5.2 错误码）"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class BizError(Exception):
    """业务错误：携带 HTTP 状态码与业务码"""

    def __init__(self, http_status: int, code: int, message: str, detail: dict | None = None):
        self.http_status = http_status
        self.code = code
        self.message = message
        self.detail = detail or {}
        super().__init__(message)


# ---- 常用业务错误 ----
def bad_request(message: str, detail: dict | None = None) -> BizError:
    return BizError(400, 40000, message, detail)


def biz_reject(message: str, detail: dict | None = None) -> BizError:
    """业务规则拒绝（40001）"""
    return BizError(400, 40001, message, detail)


def unauthorized(message: str = "未登录或登录已过期", code: int = 40100) -> BizError:
    return BizError(401, code, message)


def forbidden(message: str = "权限不足") -> BizError:
    return BizError(403, 40300, message)


def not_found(message: str = "资源不存在或已下线") -> BizError:
    return BizError(404, 40400, message)


def conflict(message: str) -> BizError:
    return BizError(409, 40900, message)


def too_many(message: str, detail: dict | None = None) -> BizError:
    return BizError(429, 42900, message, detail)


def file_invalid(message: str) -> BizError:
    return BizError(422, 42200, message)


def register_exception_handlers(app: FastAPI) -> None:
    """注册统一异常处理器"""

    @app.exception_handler(BizError)
    async def _biz_error_handler(_: Request, exc: BizError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.http_status,
            content={"code": exc.code, "message": exc.message, "detail": exc.detail},
        )
