"""API 路由统一入口"""
from fastapi import APIRouter

from . import admin, public

router = APIRouter(prefix="/api")
router.include_router(admin.router)
router.include_router(public.router)
