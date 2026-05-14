"""FastAPI main application."""
import asyncio
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import engine, SessionLocal, get_db
from app.database import Base
from app.models import ScrapeJob
from app.schemas import ScrapeTriggerRequest, HealthResponse, ScrapeJobResponse
from app.routers import news_router, literature_router, compounds_router
from app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and start scheduler
    Base.metadata.create_all(bind=engine)

    try:
        from app.scheduler import start_scheduler
        start_scheduler()
    except Exception as e:
        print(f"Scheduler start failed (non-fatal): {e}")

    yield

    # Shutdown
    try:
        from app.scheduler import stop_scheduler
        stop_scheduler()
    except Exception:
        pass


app = FastAPI(
    title="Pharma Scraper API",
    description="Auto-scraping system for pharmaceutical industry news, literature, and compounds",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(news_router)
app.include_router(literature_router)
app.include_router(compounds_router)


@app.get("/api/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)):
    """Health check endpoint."""
    try:
        db.execute("SELECT 1")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"

    return HealthResponse(
        status="healthy",
        database=db_status,
        timestamp=datetime.utcnow()
    )


async def run_scraper_job(job_type: str):
    """Run a specific scraper job."""
    if job_type == "news" or job_type == "all":
        from app.scheduler import run_news_scraper
        await run_news_scraper()

    if job_type == "literature" or job_type == "all":
        from app.scheduler import run_literature_scraper
        await run_literature_scraper()

    if job_type == "compounds" or job_type == "all":
        from app.scheduler import run_compound_scraper
        await run_compound_scraper()


@app.post("/api/scrape/trigger")
async def trigger_scrape(
    request: ScrapeTriggerRequest = None,
    background_tasks: BackgroundTasks = BackgroundTasks()
):
    """Manually trigger a scrape job."""
    job_type = request.job_type if request else None

    # Run in background
    background_tasks.add_task(run_scraper_job, job_type or "all")

    return {
        "status": "triggered",
        "job_type": job_type or "all",
        "message": "Scrape job started in background"
    }


@app.get("/api/jobs", response_model=list[ScrapeJobResponse])
def get_jobs(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Get scrape job history."""
    jobs = db.query(ScrapeJob).order_by(ScrapeJob.created_at.desc()).offset(skip).limit(limit).all()
    return jobs


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)