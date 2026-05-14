"""APScheduler-based job scheduler."""
import asyncio
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from app.config import settings
from app.database import SessionLocal
from app.models import ScrapeJob, NewsArticle, LiteratureArticle, ChemicalCompound


scheduler = AsyncIOScheduler()


async def run_news_scraper():
    """Job: scrape all news sources."""
    from app.scrapers.news import NewsScraper
    from app.notifier import notifier

    db = SessionLocal()
    job = ScrapeJob(job_type="news", status="running", started_at=datetime.utcnow())
    db.add(job)
    db.commit()
    job_id = job.id

    try:
        scraper = NewsScraper(sources=settings.news_sources)
        articles = await scraper.scrape_all()
        count = scraper.save_articles(articles)

        # Update job status
        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "completed"
        db_job.completed_at = datetime.utcnow()
        db_job.items_found = count
        db.commit()

        # Send notification
        if count > 0:
            recent = db.query(NewsArticle).order_by(NewsArticle.created_at.desc()).limit(5).all()
            await notifier.send_news_digest([{"title": a.title, "source_name": a.source_name, "source_url": a.source_url} for a in recent])

        print(f"News scraper completed: {count} articles saved")
    except Exception as e:
        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "failed"
        db_job.completed_at = datetime.utcnow()
        db_job.error_message = str(e)
        db.commit()
        print(f"News scraper failed: {e}")
    finally:
        db.close()


async def run_literature_scraper():
    """Job: scrape all literature sources."""
    from app.scrapers.literature import LiteratureScraper
    from app.notifier import notifier

    db = SessionLocal()
    job = ScrapeJob(job_type="literature", status="running", started_at=datetime.utcnow())
    db.add(job)
    db.commit()
    job_id = job.id

    try:
        scraper = LiteratureScraper()
        articles = await scraper.scrape_all()
        count = scraper.save_articles(articles)

        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "completed"
        db_job.completed_at = datetime.utcnow()
        db_job.items_found = count
        db.commit()

        if count > 0:
            recent = db.query(LiteratureArticle).order_by(LiteratureArticle.created_at.desc()).limit(5).all()
            await notifier.send_literature_digest([{"title": a.title, "journal": a.journal, "doi": a.doi} for a in recent])

        print(f"Literature scraper completed: {count} articles saved")
    except Exception as e:
        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "failed"
        db_job.completed_at = datetime.utcnow()
        db_job.error_message = str(e)
        db.commit()
        print(f"Literature scraper failed: {e}")
    finally:
        db.close()


async def run_compound_scraper():
    """Job: scrape all compounds."""
    from app.scrapers.chemistry import ChemistryScraper

    db = SessionLocal()
    job = ScrapeJob(job_type="compounds", status="running", started_at=datetime.utcnow())
    db.add(job)
    db.commit()
    job_id = job.id

    try:
        scraper = ChemistryScraper()
        compounds = await scraper.scrape_all()
        count = scraper.save_compounds(compounds)

        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "completed"
        db_job.completed_at = datetime.utcnow()
        db_job.items_found = count
        db.commit()

        print(f"Compound scraper completed: {count} compounds saved")
    except Exception as e:
        db_job = db.query(ScrapeJob).get(job_id)
        db_job.status = "failed"
        db_job.completed_at = datetime.utcnow()
        db_job.error_message = str(e)
        db.commit()
        print(f"Compound scraper failed: {e}")
    finally:
        db.close()


def start_scheduler():
    """Start the APScheduler."""
    # News: 8:00 AM every day
    scheduler.add_job(run_news_scraper, CronTrigger(hour=8, minute=0), id="news_scraper")

    # Literature: 9:00 AM every day
    scheduler.add_job(run_literature_scraper, CronTrigger(hour=9, minute=0), id="literature_scraper")

    # Compounds: 10:00 AM every day
    scheduler.add_job(run_compound_scraper, CronTrigger(hour=10, minute=0), id="compound_scraper")

    scheduler.start()
    print("Scheduler started - jobs scheduled for 8AM/9AM/10AM daily")


def stop_scheduler():
    """Stop the APScheduler."""
    scheduler.shutdown(wait=False)