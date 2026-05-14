"""Scraper package."""
from app.scrapers.news import NewsScraper
from app.scrapers.literature import LiteratureScraper
from app.scrapers.chemistry import ChemistryScraper

__all__ = ["NewsScraper", "LiteratureScraper", "ChemistryScraper"]