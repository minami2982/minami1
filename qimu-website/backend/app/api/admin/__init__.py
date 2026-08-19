"""后台管理路由聚合"""
from fastapi import APIRouter

from . import (
    applicants,
    auth,
    banners,
    bookings,
    cases,
    categories,
    dashboard,
    jobs,
    news,
    pages,
    products,
    settings,
    upload,
    users,
)

router = APIRouter()
for mod in (
    auth,
    upload,
    categories,
    products,
    cases,
    news,
    jobs,
    applicants,
    bookings,
    pages,
    banners,
    settings,
    users,
    dashboard,
):
    router.include_router(mod.router)
