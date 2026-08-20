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
    feedbacks,
    jobs,
    news,
    pages,
    password,
    products,
    settings,
    upload,
    users,
)

router = APIRouter()
for mod in (
    auth,
    password,
    upload,
    categories,
    products,
    cases,
    news,
    jobs,
    applicants,
    bookings,
    feedbacks,
    pages,
    banners,
    settings,
    users,
    dashboard,
):
    router.include_router(mod.router)
