from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class NewsArticleBase(BaseModel):
    title: str
    summary: Optional[str] = None
    source_url: str
    source_name: str
    published_at: Optional[datetime] = None


class NewsArticleCreate(NewsArticleBase):
    pass


class NewsArticleResponse(NewsArticleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class LiteratureArticleBase(BaseModel):
    pmid: Optional[str] = None
    title: str
    authors: Optional[str] = None
    journal: Optional[str] = None
    published_at: Optional[datetime] = None
    doi: Optional[str] = None
    abstract: Optional[str] = None


class LiteratureArticleResponse(LiteratureArticleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class ChemicalCompoundBase(BaseModel):
    cid: Optional[str] = None
    name: str
    smiles: Optional[str] = None
    molecular_formula: Optional[str] = None
    molecular_weight: Optional[float] = None
    synonyms: Optional[str] = None


class ChemicalCompoundResponse(ChemicalCompoundBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class ScrapeJobResponse(BaseModel):
    id: int
    job_type: str
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    items_found: int
    created_at: datetime

    class Config:
        from_attributes = True


class ScrapeTriggerRequest(BaseModel):
    job_type: Optional[str] = None  # news, literature, compounds, or None for all


class HealthResponse(BaseModel):
    status: str
    database: str
    timestamp: datetime