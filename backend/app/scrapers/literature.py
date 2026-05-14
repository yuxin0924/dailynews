"""Scraper for scientific literature from PubMed and journals."""
import asyncio
import feedparser
import urllib.parse
from datetime import datetime
from typing import List, Optional

from app.scrapers.base import BaseScraper
from app.models import LiteratureArticle, SessionLocal
from app.config import settings


class LiteratureScraper(BaseScraper):
    def __init__(self, search_terms: List[str] = None, journal_feeds: List[dict] = None):
        super().__init__()
        self.search_terms = search_terms or settings.literature_search_terms
        self.journal_feeds = journal_feeds or settings.journal_feeds
        self.pubmed_base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"

    async def search_pubmed(self, term: str, max_results: int = 20) -> List[dict]:
        """Search PubMed using E-utilities API."""
        params = {
            "db": "pubmed",
            "term": term,
            "retmax": max_results,
            "retmode": "json",
            "sort": "date"
        }
        url = f"{self.pubmed_base}/esearch.fcgi?{urllib.parse.urlencode(params)}"
        data = await self.fetch_json(url)

        if not data or "esearchresult" not in data:
            return []

        id_list = data["esearchresult"].get("idlist", [])
        if not id_list:
            return []

        # Fetch summaries for the IDs
        ids_str = ",".join(id_list)
        summary_url = f"{self.pubmed_base}/esummary.fcgi?db=pubmed&id={ids_str}&retmode=json"
        summary_data = await self.fetch_json(summary_url)

        articles = []
        if summary_data and "result" in summary_data:
            for pmid in id_list:
                result = summary_data["result"].get(pmid, {})
                if result:
                    title = result.get("title", "")
                    authors = ", ".join([a.get("name", "") for a in result.get("authors", [])])
                    journal = result.get("source", "")
                    pub_date = result.get("pubdate", "")
                    doi = result.get("elocationid", "").replace("doi: ", "")

                    published_at = None
                    if pub_date:
                        try:
                            if len(pub_date) >= 4:
                                published_at = datetime(int(pub_date[:4]), 1, 1)
                        except Exception:
                            pass

                    if title:
                        articles.append({
                            "pmid": pmid,
                            "title": title,
                            "authors": authors,
                            "journal": journal,
                            "published_at": published_at,
                            "doi": doi,
                            "abstract": "",
                        })

        return articles

    def _parse_journal_rss(self, content: str, journal_name: str) -> List[dict]:
        """Parse journal RSS feed."""
        articles = []
        feed = feedparser.parse(content)

        for entry in feed.entries[:20]:
            title = entry.get("title", "").strip()
            link = entry.get("link", "")
            authors = ", ".join([a.get("name", "") for a in entry.get("authors", [])])

            published_at = None
            if hasattr(entry, "published_parsed") and entry.published_parsed:
                try:
                    published_at = datetime(*entry.published_parsed[:6])
                except Exception:
                    pass

            doi = ""
            if hasattr(entry, "doi"):
                doi = entry.doi
            elif hasattr(entry, "identifier"):
                doi = entry.identifier

            if title:
                articles.append({
                    "pmid": None,
                    "title": title,
                    "authors": authors,
                    "journal": journal_name,
                    "published_at": published_at,
                    "doi": doi,
                    "abstract": "",
                })

        return articles

    async def scrape_journals(self) -> List[dict]:
        """Scrape all journal RSS feeds."""
        all_articles = []
        for feed in self.journal_feeds:
            content = await self.fetch(feed["url"])
            if content:
                articles = self._parse_journal_rss(content, feed["name"])
                all_articles.extend(articles)
            await asyncio.sleep(1)
        return all_articles

    async def scrape_all(self) -> List[dict]:
        """Scrape PubMed and journals."""
        all_articles = []

        # Search PubMed for each term
        for term in self.search_terms:
            articles = await self.search_pubmed(term)
            all_articles.extend(articles)
            await asyncio.sleep(1)  # Respect rate limits

        # Add journal articles
        journal_articles = await self.scrape_journals()
        all_articles.extend(journal_articles)

        return all_articles

    def save_articles(self, articles: List[dict]) -> int:
        """Save articles to database, avoiding duplicates."""
        db = SessionLocal()
        saved_count = 0

        try:
            for article_data in articles:
                # Check for duplicate by title
                existing = db.query(LiteratureArticle).filter(
                    LiteratureArticle.title == article_data["title"]
                ).first()

                if not existing:
                    article = LiteratureArticle(**article_data)
                    db.add(article)
                    saved_count += 1

            db.commit()
        except Exception as e:
            db.rollback()
            print(f"Error saving literature: {e}")
        finally:
            db.close()

        return saved_count