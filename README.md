# Pharma Scraper - 医药情报自动抓取系统

一个每日自动抓取医药行业新闻、科学文献和化合物数据的网页应用。

## 功能特性

- **新闻抓取**：自动抓取 MNC 跨国药企官网（Pfizer、Novartis、Roche 等）和行业媒体（FiercePharma、Endpoints News 等）的 RSS 新闻
- **文献抓取**：从 PubMed 和 Cell、Nature、Science 等期刊 RSS 获取最新科学文献
- **化合物数据**：从 PubChem 获取关注分子的化学信息（分子式、SMILES、分子量等）
- **飞书通知**：每日定时汇总推送到飞书群机器人
- **网页 Dashboard**：可视化展示所有抓取数据

## 技术栈

- **后端**：Python 3.11 + FastAPI + SQLite + APScheduler
- **前端**：React 18 + Vite + TailwindCSS
- **部署**：Docker + Docker Compose

## 快速开始

### 1. 配置文件

在 `pharma-scraper/` 目录创建 `.env` 文件：

```bash
# 飞书 Webhook（可选）
FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/你的webhook地址
```

### 2. 启动服务

```bash
cd pharma-scraper
docker-compose up -d
```

访问：
- 前端：http://localhost:5173
- 后端 API：http://localhost:8000/docs

### 3. 本地开发

```bash
# 后端
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# 前端
cd frontend
npm install
npm run dev
```

## 数据源

### 新闻源（9个）
- Pfizer、Novartis、Roche、AstraZeneca、Lilly、MSD
- FiercePharma、Endpoints News、BioPharma Dive

### 文献源
- PubMed（搜索词：drug pipeline, CAR-T, gene therapy 等）
- Cell、Nature Biotechnology、Science Advances RSS

### 化合物
- PubChem（预置：aspirin, ibuprofen, doxorubicin 等）

## 定时任务

| 时间 | 任务 |
|------|------|
| 08:00 | 抓取新闻 |
| 09:00 | 抓取文献 |
| 10:00 | 查询 PubChem 化合物 |
| 10:30 | 飞书通知汇总 |

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/news | 获取新闻列表 |
| GET | /api/literature | 获取文献列表 |
| GET | /api/compounds | 获取化合物 |
| GET | /api/compounds/search?name=xxx | 搜索化合物 |
| POST | /api/scrape/trigger | 手动触发抓取 |
| GET | /api/health | 健康检查 |

## 项目结构

```
pharma-scraper/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI 入口
│   │   ├── config.py        # 配置
│   │   ├── database.py      # 数据库
│   │   ├── models.py        # 数据模型
│   │   ├── schemas.py       # Pydantic 模型
│   │   ├── routers/         # API 路由
│   │   ├── scrapers/        # 抓取器
│   │   ├── scheduler.py     # 定时任务
│   │   └── notifier.py      # 飞书通知
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/           # 页面组件
│       └── components/       # 通用组件
├── docker-compose.yml
└── README.md
```

## 配置说明

### 修改新闻源

编辑 `backend/app/config.py` 中的 `news_sources` 列表：

```python
news_sources: List[dict] = [
    {"name": "你的来源", "url": "https://example.com/rss", "type": "rss"},
]
```

### 修改文献搜索词

编辑 `backend/app/config.py` 中的 `literature_search_terms`：

```python
literature_search_terms: List[str] = [
    "your search term",
]
```

### 修改化合物关注列表

编辑 `backend/app/config.py` 中的 `compound_watchlist`：

```python
compound_watchlist: List[str] = [
    "drug name",
]
```

## 飞书机器人配置

1. 在飞书群中添加"自定义机器人"
2. 复制 Webhook URL
3. 填入 `.env` 文件的 `FEISHU_WEBHOOK_URL`

## License

MIT