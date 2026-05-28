import crypto from "node:crypto";

export function hasFeishuConfig(env = process.env) {
  return Boolean(env.FEISHU_WEBHOOK_URL);
}

export async function sendFeishuMarkdown(markdown, env = process.env) {
  if (!env.FEISHU_WEBHOOK_URL) {
    return { ok: false, skipped: true, reason: "FEISHU_WEBHOOK_URL is not configured." };
  }
  return postFeishu({
    msg_type: "interactive",
    card: {
      config: { wide_screen_mode: true },
      header: {
        title: { tag: "plain_text", content: "BioHarbor Signal" },
        template: "turquoise"
      },
      elements: [
        {
          tag: "div",
          text: {
            tag: "lark_md",
            content: markdown
          }
        }
      ]
    }
  }, env);
}

export async function sendFeishuSignal(signal, env = process.env, mode = "card") {
  if (mode === "markdown") {
    return sendFeishuMarkdown(signalToMarkdown(signal), env);
  }
  return sendFeishuRichCard([signal], {
    title: "BioHarbor 单条情报",
    subtitle: "来自网页端手动推送"
  }, env);
}

export async function sendFeishuDigest(events, env = process.env, mode = "card") {
  if (!events.length) {
    return { ok: false, skipped: true, reason: "No events to push." };
  }
  if (mode === "markdown") {
    const lines = events.slice(0, 8).map((event, index) => {
      const url = event.link ? ` [source](${event.link})` : "";
      return `${index + 1}. **${escapeMarkdown(event.title)}**\n${event.category} / ${event.track} / Heat ${event.score}${url}`;
    });
    return sendFeishuMarkdown(`**BioHarbor 热点摘要**\n\n${lines.join("\n\n")}`, env);
  }
  return sendFeishuRichCard(events.slice(0, 8), {
    title: "BioHarbor 生物医药热点摘要",
    subtitle: "中国 biotech 出海与全球 pharma 动态"
  }, env);
}

export async function sendFeishuRichCard(events, meta = {}, env = process.env) {
  if (!env.FEISHU_WEBHOOK_URL) {
    return { ok: false, skipped: true, reason: "FEISHU_WEBHOOK_URL is not configured." };
  }

  const elements = events.flatMap((event, index) => {
    const title = `**${index + 1}. ${escapeMarkdown(event.title)}**`;
    const facts = [
      `**类型**：${escapeMarkdown(event.category)}`,
      `**赛道**：${escapeMarkdown(event.track)}`,
      `**热度**：${event.score}`,
      event.source ? `**来源**：${escapeMarkdown(event.source)}` : "",
      event.impact ? `**影响**：${escapeMarkdown(event.impact)}` : ""
    ].filter(Boolean).join("   ");
    const summary = escapeMarkdown(event.aiSummary || event.summary || "");
    const block = [
      {
        tag: "div",
        text: {
          tag: "lark_md",
          content: `${title}\n${facts}\n\n${summary}`
        }
      }
    ];
    if (event.link) {
      block.push({
        tag: "action",
        actions: [
          {
            tag: "button",
            text: { tag: "plain_text", content: "打开来源" },
            type: "primary",
            url: event.link
          }
        ]
      });
    }
    if (index < events.length - 1) block.push({ tag: "hr" });
    return block;
  });

  elements.push({
    tag: "note",
    elements: [
      { tag: "plain_text", content: "自动情报仅用于筛选线索，关键事实请回到公告、IR、SEC、会议或监管原文核验。" }
    ]
  });

  return postFeishu({
    msg_type: "interactive",
    card: {
      config: { wide_screen_mode: true },
      header: {
        title: { tag: "plain_text", content: meta.title || "BioHarbor" },
        subtitle: { tag: "plain_text", content: meta.subtitle || "Biopharma intelligence" },
        template: "turquoise"
      },
      elements
    }
  }, env);
}

function signalToMarkdown(signal) {
  const markdown = [
    `**${escapeMarkdown(signal.title)}**`,
    "",
    `**Category:** ${signal.category} | **Track:** ${signal.track} | **Heat:** ${signal.score}`,
    `**Source:** ${signal.source}`,
    signal.company ? `**Company:** ${signal.company}` : "",
    "",
    escapeMarkdown(signal.aiSummary || signal.summary),
    signal.bdRelevance ? `\n**BD relevance:** ${escapeMarkdown(signal.bdRelevance)}` : "",
    signal.link ? `\n[Open source](${signal.link})` : ""
  ].filter(Boolean).join("\n");
  return markdown;
}

async function postFeishu(payload, env) {
  const body = maybeSign(payload, env);
  const response = await fetch(env.FEISHU_WEBHOOK_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const text = await response.text();
  const parsedBody = parseMaybeJson(text);
  return {
    ok: response.ok && !isFeishuError(parsedBody),
    status: response.status,
    body: parsedBody
  };
}

function isFeishuError(body) {
  if (!body || typeof body !== "object") return false;
  if (typeof body.code === "number") return body.code !== 0;
  if (typeof body.StatusCode === "number") return body.StatusCode !== 0;
  return false;
}

function maybeSign(payload, env) {
  if (!env.FEISHU_SECRET) return payload;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const stringToSign = `${timestamp}\n${env.FEISHU_SECRET}`;
  const sign = crypto.createHmac("sha256", stringToSign).update("").digest("base64");
  return { ...payload, timestamp, sign };
}

function parseMaybeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function escapeMarkdown(value) {
  return String(value || "")
    .replace(/[<>]/g, "")
    .replace(/\n{3,}/g, "\n\n");
}
