"""Scraper for news articles from RSS feeds and HTML pages."""
import feedparser
from bs4 import BeautifulSoup
from datetime import datetime
from typing import List, Optional
from dateutil.parser import parse as parse_date

from app.scrapers.base import BaseScraper
from app.models import NewsArticle, SessionLocal


class NewsScraper(BaseScraper):
    def __init__(self, sources: List[dict]):
        super().__init__()
        self.sources = sources

    def _parse_rss(self, content: str, source_name: str) -> List[dict]:
        """Parse RSS/Atom feed and extract articles."""
        articles = []
        feed = feedparser.parse(content)

        for entry in feed.entries[:20]:  # Limit to 20 per source
            title = entry.get("title", "").strip()
            link = entry.get("link", "")
            summary = ""
            if hasattr(entry, "summary"):
                summary = entry.summary
            elif hasattr(entry, "description"):
                summary = entry.description
            # Clean HTML from summary
            if summary:
                soup = BeautifulSoup(summary, "html.parser")
                summary = soup.get_text()[:500]

            published_at = None
            if hasattr(entry, "published_parsed") and entry.published_parsed:
                try:
                    published_at = datetime(*entry.published_parsed[:6])
                except Exception:
                    pass
            elif hasattr(entry, "updated_parsed") and entry.updated_parsed:
                try:
                    published_at = datetime(*entry.updated_parsed[:6])
                except Exception:
                    pass

            if title and link:
                articles.append({
                    "title": title,
                    "summary": summary,
                    "source_url": link,
                    "source_name": source_name,
                    "published_at": published_at,
                })

        return articles

    def _parse_html(self, content: str, source_name: str) -> List[dict]:
        """Parse HTML page and extract articles."""
        articles = []
        soup = BeautifulSoup(content, "html.parser")

        # Try common article patterns
        for article in soup.find_all("article")[:20]:
            title_elem = article.find("h2") or article.find("h3") or article.find("a")
            link_elem = article.find("a")

            if title_elem and link_elem:
                title = title_elem.get_text().strip()
                link = link_elem.get("href", "")
                if link and not link.startswith("http"):
                    link = "https://" + source_name + link

                if title and link:
                    articles.append({
                        "title": title,
                        "summary": "",
                        "source_url": link,
                        "source_name": source_name,
                        "published_at": None,
                    })

        return articles

    async def scrape_source(self, source: dict) -> List[dict]:
        """Scrape a single news source."""
        content = await self.fetch(source["url"])
        if not content:
            return []

        if source.get("type") == "rss":
            return self._parse_rss(content, source["name"])
        else:
            return self._parse_html(content, source["name"])

    async def scrape_all(self) -> List[dict]:
        """Scrape all configured news sources."""
        all_articles = []
        for source in self.sources:
            articles = await self.scrape_source(source)
            all_articles.extend(articles)
            await asyncio.sleep(1)  # Rate limiting
        return all_articles

    def save_articles(self, articles: List[dict]) -> int:
        """Save articles to database, avoiding duplicates."""
        db = SessionLocal()
        saved_count = 0

        try:
            for article_data in articles:
                # Check for duplicate
                existing = db.query(NewsArticle).filter(
                    NewsArticle.title == article_data["title"],
                    NewsArticle.source_name == article_data["source_name"]
                ).first()

                if not existing:
                    article = NewsArticle(**article_data)
                    db.add(article)
                    saved_count += 1

            db.commit()
        except Exception as e:
            db.rollback()
            print(f"Error saving articles: {e}")
        finally:
            db.close()

        return saved_count