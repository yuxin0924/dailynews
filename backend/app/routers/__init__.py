"""API routers package."""
from app.routers.news import router as news_router
from app.routers.literature import router as literature_router
from app.routers.compounds import router as compounds_router

__all__ = ["news_router", "literature_router", "compounds_router"]