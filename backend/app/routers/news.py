from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional

from app.database import get_db
from app.models import NewsArticle
from app.schemas import NewsArticleResponse

router = APIRouter(prefix="/api/news", tags=["news"])


@router.get("", response_model=List[NewsArticleResponse])
def get_news(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    keyword: Optional[str] = None,
    source: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get news articles with optional filtering."""
    query = db.query(NewsArticle)

    if keyword:
        query = query.filter(NewsArticle.title.contains(keyword))
    if source:
        query = query.filter(NewsArticle.source_name == source)

    articles = query.order_by(desc(NewsArticle.published_at)).offset(skip).limit(limit).all()
    return articles


@router.get("/sources")
def get_news_sources(db: Session = Depends(get_db)):
    """Get list of unique news sources."""
    sources = db.query(NewsArticle.source_name).distinct().all()
    return {"sources": [s[0] for s in sources]}


@router.get("/count")
def get_news_count(
    keyword: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get total count of news articles."""
    query = db.query(NewsArticle)
    if keyword:
        query = query.filter(NewsArticle.title.contains(keyword))
    return {"count": query.count()}