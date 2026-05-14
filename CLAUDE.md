# 医药情报自动抓取系统

本系统每日自动抓取医药行业新闻、科学文献和化合物数据。

## 技术栈

- 后端：Python 3.11 + FastAPI + SQLite + APScheduler
- 前端：React 18 + Vite + TailwindCSS
- 部署：Docker + Docker Compose

## 关键文件

- [backend/app/main.py](backend/app/main.py) - FastAPI 入口
- [backend/app/scrapers/](backend/app/scrapers/) - 抓取器模块
- [backend/app/scheduler.py](backend/app/scheduler.py) - 定时任务
- [frontend/src/pages/](frontend/src/pages/) - 前端页面

## 运行

```bash
docker-compose up -d
```