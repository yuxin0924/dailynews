# BioHarbor / bionews

BioHarbor 现在优先作为“生物医药新闻精选”入口：只保留新闻、解释和出处，不做销售线索、客户跟进或复核队列。

当前前端版本聚焦两类读者：

- 极速阅读版：面向熟悉行业的中高级 BD，快速扫新闻重点、关键事实和推荐理由。
- 科普版：面向初级生物医药从业者，先解释 ADC、KRAS、PFS、CAR-T 等概念，再读新闻。
- 信任设计：每条新闻保留原文链接、来源层级和追溯说明。
- 学习闭环：用 Concept Completion 跟踪当天概念学习完成度。
- 飞书分发：规划双版本日报推送，早上极速摘要，中午补科普解释。

后端和飞书相关 API 仍保留，后续可继续接入真实新闻抓取、日报推送和反馈回流。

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
index.html              双版本生物医药新闻精选前端
styles.css              历史前端样式
app.js                  历史前端交互与 API 调用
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

1. 将静态 mock 新闻替换为真实新闻池，保留 `summaryFast` 和 `summaryPopular` 双摘要。
2. 为每条新闻补 `sourceTier` 和 `traceNote`，确保摘要可追溯。
3. 将 Concept Completion 数据接入本地存储，形成用户学习记录。
4. 增加飞书双版本日报，把极速版和科普版分别推送到内部群。
