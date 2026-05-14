from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional

from app.database import get_db
from app.models import LiteratureArticle
from app.schemas import LiteratureArticleResponse

router = APIRouter(prefix="/api/literature", tags=["literature"])


@router.get("", response_model=List[LiteratureArticleResponse])
def get_literature(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    keyword: Optional[str] = None,
    journal: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get literature articles with optional filtering."""
    query = db.query(LiteratureArticle)

    if keyword:
        query = query.filter(
            (LiteratureArticle.title.contains(keyword)) |
            (LiteratureArticle.abstract.contains(keyword))
        )
    if journal:
        query = query.filter(LiteratureArticle.journal == journal)

    articles = query.order_by(desc(LiteratureArticle.published_at)).offset(skip).limit(limit).all()
    return articles


@router.get("/journals")
def get_journals(db: Session = Depends(get_db)):
    """Get list of unique journals."""
    journals = db.query(LiteratureArticle.journal).distinct().all()
    return {"journals": [j[0] for j in journals if j[0]]}


@router.get("/count")
def get_literature_count(
    keyword: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get total count of literature articles."""
    query = db.query(LiteratureArticle)
    if keyword:
        query = query.filter(LiteratureArticle.title.contains(keyword))
    return {"count": query.count()}