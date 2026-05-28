# BioHarbor

BioHarbor 是一个本地优先的全栈情报系统，用来追踪中国 biotech 出海交易，以及全球 pharma 在管线、交易、临床会议、监管、IR、SEC 和专利方面的动态。

当前版本是可运行 MVP：

- 前端监控台：筛选、搜索、热度评分、来源地图、手动录入、飞书推送。
- Node 后端：静态文件服务、JSON 本地存储、公开源扫描、规则分类、可选 AI 增强。
- 飞书机器人：支持 Markdown 简报、富文本卡片、单条信号推送和 Webhook 测试。
- Mac mini 友好：无第三方 npm 依赖，Node.js 18+ 即可运行。

## 本地运行

```bash
npm start
```

默认地址：

```text
http://localhost:4173
```

检查语法：

```bash
npm run check
```

## 配置

复制 `.env.example` 中的变量到你的 shell、`.env` 管理器或 macOS launchd 配置里。

```bash
PORT=4173
FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/your-token
FEISHU_SECRET=
AI_API_KEY=
AI_BASE_URL=
AI_MODEL=
SCAN_INTERVAL_MINUTES=0
```

说明：

- 未配置 `FEISHU_WEBHOOK_URL` 时，飞书推送会跳过但不会影响系统运行。
- 如果飞书机器人开启了签名校验，填写 `FEISHU_SECRET`。系统会自动生成 `timestamp` 和 `sign`。
- 未配置 `AI_API_KEY` 和 `AI_BASE_URL` 时，系统使用本地规则做分类和热度评分。
- `SCAN_INTERVAL_MINUTES` 大于 0 时会启动后台定时扫描。

## Mac mini 部署

1. 安装 Node.js 18+，推荐 Homebrew：`brew install node`。
2. 将项目放到 Mac mini，例如 `/Users/YOUR_USER/bionews`。
3. 复制 `.env.example` 为 `.env`，填入飞书 Webhook 和可选签名密钥。
4. 执行 `npm start` 验证页面和 API。
5. 需要开机自启动时，参考 `deploy/macos/com.bioharbor.app.plist.example`，替换其中的用户名、项目路径和 Node 路径，然后加载到 `launchd`。

## 目录

```text
index.html              前端结构
styles.css              前端样式
app.js                  前端交互与 API 调用
server.mjs              Node HTTP/API 入口
server/collectors.mjs   公开源抓取器
server/analyzer.mjs     分类、评分、可选 AI 增强
server/feishu.mjs       飞书机器人推送
server/sourceCatalog.mjs 信号源目录
server/store.mjs        本地 JSON 存储
data/events.json        事件数据，首次启动自动生成
data/runs.json          扫描运行记录，首次启动自动生成
```

## 下一步建议

1. 把付费源、公司 IR 和会议摘要接入为手动导入或私有爬虫。
2. 将 `data/events.json` 替换为 SQLite，便于在 Mac mini 上长期运行和备份。
3. 为 SEC、ClinicalTrials.gov、Google Patents 增加更细的查询策略和去重逻辑。
4. 增加 nightly digest，把高分信号自动推送到飞书群。
