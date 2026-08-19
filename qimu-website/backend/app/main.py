"""FastAPI 应用入口（对齐开发技术文档 §3.2）"""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .api import router as api_router
from .config import get_settings
from .core.errors import register_exception_handlers

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="栖木家居官网与后台内容管理系统 API（Swagger 文档）",
)

# CORS（前端 dev 跨域）
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 统一业务异常处理
register_exception_handlers(app)

# 静态文件：仅公开「图片」子目录（前台展示用）。
# 简历等敏感文件落在 uploads/resumes/，绝不公开挂载——必须经鉴权端点
# /api/admin/applicants/{id}/resume（HR 角色）流式返回，杜绝 PII 匿名下载。
# StaticFiles 默认会校验目录存在，故挂载前确保目录已创建，避免全新克隆启动即崩溃。
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
_images_dir = os.path.join(settings.UPLOAD_DIR, "images")
os.makedirs(_images_dir, exist_ok=True)
app.mount("/uploads/images", StaticFiles(directory=_images_dir), name="uploads_images")


@app.get("/api/health", tags=["system"], summary="健康检查")
def health() -> dict:
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION}


# 全部 API 路由（认证/上传已注册，业务接口 Phase 2 扩展）
app.include_router(api_router)
