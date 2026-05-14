from sqlalchemy import Column, Integer, String, Text, Float, DateTime
from datetime import datetime

from app.database import Base


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    summary = Column(Text, nullable=True)
    source_url = Column(String(1000), nullable=False)
    source_name = Column(String(100), nullable=False)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class LiteratureArticle(Base):
    __tablename__ = "literature_articles"

    id = Column(Integer, primary_key=True, index=True)
    pmid = Column(String(50), nullable=True)
    title = Column(String(1000), nullable=False)
    authors = Column(Text, nullable=True)
    journal = Column(String(200), nullable=True)
    published_at = Column(DateTime, nullable=True)
    doi = Column(String(100), nullable=True)
    abstract = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ChemicalCompound(Base):
    __tablename__ = "chemical_compounds"

    id = Column(Integer, primary_key=True, index=True)
    cid = Column(String(50), nullable=True)
    name = Column(String(500), nullable=False)
    smiles = Column(String(2000), nullable=True)
    molecular_formula = Column(String(200), nullable=True)
    molecular_weight = Column(Float, nullable=True)
    synonyms = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ScrapeJob(Base):
    __tablename__ = "scrape_jobs"

    id = Column(Integer, primary_key=True, index=True)
    job_type = Column(String(50), nullable=False)  # news, literature, compounds
    status = Column(String(20), default="pending")  # pending, running, completed, failed
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    items_found = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)