"""前台公开路由聚合"""
from fastapi import APIRouter

from . import cases, catalog, home, jobs, leads, news, site

router = APIRouter()
router.include_router(home.router)
router.include_router(catalog.router)
router.include_router(cases.router)
router.include_router(news.router)
router.include_router(jobs.router)
router.include_router(leads.router)
router.include_router(site.router)
