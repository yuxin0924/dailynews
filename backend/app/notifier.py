"""Feishu/Lark webhook notifier."""
import httpx
from typing import List, Dict

from app.config import settings


class FeishuNotifier:
    def __init__(self, webhook_url: str = None):
        self.webhook_url = webhook_url or settings.feishu_webhook_url

    async def send_card(self, title: str, content: str, url: str = None) -> bool:
        """Send a message card to Feishu webhook."""
        if not self.webhook_url:
            print("Feishu webhook URL not configured")
            return False

        card = {
            "msg_type": "interactive",
            "card": {
                "tag": "div",
                "elements": [
                    {
                        "tag": "markdown",
                        "content": f"**{title}**"
                    },
                    {
                        "tag": "div",
                        "text": {
                            "tag": "plain_text",
                            "content": content[:500]
                        }
                    }
                ]
            }
        }

        if url:
            card["card"]["elements"].append({
                "tag": "a",
                "text": {"tag": "plain_text", "content": "查看原文"},
                "href": {"url": url}
            })

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(self.webhook_url, json=card, timeout=10)
                return response.status_code == 200
        except Exception as e:
            print(f"Error sending Feishu notification: {e}")
            return False

    async def send_news_digest(self, articles: List[Dict]) -> bool:
        """Send a digest of news articles."""
        if not articles:
            return False

        elements = [
            {
                "tag": "markdown",
                "content": "### 医药行业新闻速递"
            },
            {"tag": "hr"}
        ]

        for article in articles[:10]:
            title = article.get("title", "")[:50]
            source = article.get("source_name", "")
            link = article.get("source_url", "")

            if link:
                elements.append({
                    "tag": "a",
                    "text": {"tag": "plain_text", "content": f"• {title} ({source})"},
                    "href": {"url": link}
                })
            else:
                elements.append({
                    "tag": "div",
                    "text": {"tag": "plain_text", "content": f"• {title} ({source})"}
                })

        card = {
            "msg_type": "interactive",
            "card": {
                "header": {
                    "title": {"tag": "plain_text", "content": "📰 今日医药情报"},
                    "template": "blue"
                },
                "elements": elements
            }
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(self.webhook_url, json=card, timeout=10)
                return response.status_code == 200
        except Exception as e:
            print(f"Error sending Feishu digest: {e}")
            return False

    async def send_literature_digest(self, articles: List[Dict]) -> bool:
        """Send a digest of literature articles."""
        if not articles:
            return False

        elements = [
            {
                "tag": "markdown",
                "content": "### 最新科学文献"
            },
            {"tag": "hr"}
        ]

        for article in articles[:10]:
            title = article.get("title", "")[:60]
            journal = article.get("journal", "")
            doi = article.get("doi", "")

            if doi:
                elements.append({
                    "tag": "a",
                    "text": {"tag": "plain_text", "content": f"• {title} [{journal}]"},
                    "href": {"url": f"https://doi.org/{doi}"}
                })
            else:
                elements.append({
                    "tag": "div",
                    "text": {"tag": "plain_text", "content": f"• {title} [{journal}]"}
                })

        card = {
            "msg_type": "interactive",
            "card": {
                "header": {
                    "title": {"tag": "plain_text", "content": "📚 最新科学文献"},
                    "template": "purple"
                },
                "elements": elements
            }
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(self.webhook_url, json=card, timeout=10)
                return response.status_code == 200
        except Exception as e:
            print(f"Error sending Feishu digest: {e}")
            return False


notifier = FeishuNotifier()