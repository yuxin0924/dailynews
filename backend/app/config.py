from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Database
    database_url: str = "sqlite:///./pharma_scraper.db"

    # Feishu Webhook
    feishu_webhook_url: str = ""

    # Scraper settings
    pubmed_api_key: str = ""
    pubchem_base_url: str = "https://pubchem.ncbi.nlm.nih.gov/rest/pug"

    # News sources (RSS feeds)
    news_sources: List[dict] = [
        {"name": "Pfizer", "url": "https://www.pfizer.com/news/rss", "type": "rss"},
        {"name": "Novartis", "url": "https://www.novartis.com/news/rss", "type": "rss"},
        {"name": "Roche", "url": "https://www.roche.com/press/rss", "type": "rss"},
        {"name": "AstraZeneca", "url": "https://www.astrazeneca.com/media-centre/rss", "type": "rss"},
        {"name": "Lilly", "url": "https://investor.lilly.com/rss", "type": "rss"},
        {"name": "MSD", "url": "https://www.merck.com/news/rss", "type": "rss"},
        {"name": "FiercePharma", "url": "https://www.fiercepharma.com/rss", "type": "rss"},
        {"name": "Endpoints News", "url": "https://endpointsnews.com/rss", "type": "rss"},
        {"name": "BioPharma Dive", "url": "https://www.biopharmadive.com/feed", "type": "rss"},
    ]

    # Literature search terms
    literature_search_terms: List[str] = [
        "cancer pipeline",
        "drug discovery clinical trial",
        "pharmaceutical M&A",
        "CAR-T cell therapy",
        "gene therapy breakthrough",
    ]

    # Compound watchlist
    compound_watchlist: List[str] = [
        "aspirin",
        "ibuprofen",
        "paracetamol",
        "doxorubicin",
        "imatinib",
        "pembrolizumab",
        "nivolumab",
    ]

    # Journal RSS feeds
    journal_feeds: List[dict] = [
        {"name": "Cell", "url": "https://www.cell.com/cell/current.rss", "type": "rss"},
        {"name": "Nature Biotech", "url": "https://www.nature.com/nbt.rss", "type": "rss"},
        {"name": "Science Advances", "url": "https://www.science.org/toc/sciadv/current.rss", "type": "rss"},
    ]

    class Config:
        env_file = ".env"


settings = Settings()