import http from "node:http";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runScan } from "./server/collectors.mjs";
import { analyzeSignal, enrichWithAi } from "./server/analyzer.mjs";
import { hasFeishuConfig, sendFeishuDigest, sendFeishuMarkdown, sendFeishuSignal } from "./server/feishu.mjs";
import { appendRun, ensureStore, readEvents, readRuns, upsertEvents } from "./server/store.mjs";
import { sourceCatalog, watchedCompanies, watchedTracks } from "./server/sourceCatalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(path.join(__dirname, ".env"));

const port = Number(process.env.PORT || 4173);
const staticRoot = __dirname;

await ensureStore();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    await serveStatic(req, res, url);
  } catch (error) {
    json(res, 500, { error: error.message });
  }
});

server.listen(port, () => {
  console.log(`BioHarbor running at http://localhost:${port}`);
});

const intervalMinutes = Number(process.env.SCAN_INTERVAL_MINUTES || 0);
if (intervalMinutes > 0) {
  setInterval(() => {
    runScanAndStore({ reason: "scheduled" }).catch((error) => console.error(error));
  }, intervalMinutes * 60 * 1000);
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    json(res, 200, {
      ok: true,
      feishuConfigured: hasFeishuConfig(),
      aiConfigured: Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL)
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/sources") {
    json(res, 200, {
      sources: sourceCatalog,
      watchedTracks,
      watchedCompanies
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/runs") {
    json(res, 200, { runs: await readRuns() });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    const events = filterEvents(await readEvents(), url.searchParams);
    json(res, 200, { events, total: events.length, stats: buildStats(events) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/events") {
    const body = await readBody(req);
    const signal = await enrichWithAi(analyzeSignal({
      title: body.title,
      summary: body.summary,
      link: body.link,
      sourceName: body.source || "Manual",
      sourceGroup: body.sourceGroup || "Manual",
      tags: body.tags || []
    }));
    const result = await upsertEvents([signal]);
    json(res, 201, { event: signal, result });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/scan") {
    const body = await readBody(req);
    const result = await runScanAndStore({ ...body, reason: "manual" });
    json(res, 200, result);
    return;
  }

  const pushMatch = url.pathname.match(/^\/api\/events\/([^/]+)\/push$/);
  if (req.method === "POST" && pushMatch) {
    const body = await readBody(req);
    const events = await readEvents();
    const event = events.find((item) => item.id === pushMatch[1]);
    if (!event) {
      json(res, 404, { error: "Event not found" });
      return;
    }
    json(res, 200, await sendFeishuSignal(event, process.env, body.mode || "card"));
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/push-digest") {
    const body = await readBody(req);
    const events = filterEvents(await readEvents(), new URLSearchParams(body.query || ""));
    json(res, 200, await sendFeishuDigest(events.slice(0, Number(body.limit || 8)), process.env, body.mode || "card"));
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/webhook-test") {
    json(res, 200, await sendFeishuMarkdown("**BioHarbor test**\n\nFeishu webhook is connected."));
    return;
  }

  json(res, 404, { error: "API route not found" });
}

function loadEnvFile(filePath) {
  if (!fsSync.existsSync(filePath)) return;
  const lines = fsSync.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

async function runScanAndStore(options = {}) {
  const startedAt = new Date().toISOString();
  const scan = await runScan(options);
  const result = await upsertEvents(scan.results);
  const run = {
    id: `${Date.now()}`,
    reason: options.reason || "manual",
    startedAt,
    finishedAt: new Date().toISOString(),
    scannedSources: scan.scannedSources,
    found: scan.results.length,
    inserted: result.inserted,
    errors: scan.errors
  };
  await appendRun(run);
  if (options.pushDigest && scan.results.length) {
    run.feishu = await sendFeishuDigest(scan.results);
  }
  return { run, events: scan.results, total: result.total };
}

function filterEvents(events, params) {
  const query = String(params.get("query") || "").trim().toLowerCase();
  const category = params.get("category") || "all";
  const track = params.get("track") || "all";
  const status = params.get("status") || "all";
  const minScore = Number(params.get("minScore") || 0);

  return events
    .filter((event) => category === "all" || event.category === category)
    .filter((event) => track === "all" || event.track === track)
    .filter((event) => status === "all" || event.status === status)
    .filter((event) => event.score >= minScore)
    .filter((event) => {
      if (!query) return true;
      return [event.title, event.summary, event.company, event.source, event.category, event.track, event.tags?.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(query);
    })
    .sort((a, b) => b.score - a.score || new Date(b.publishedAt) - new Date(a.publishedAt));
}

function buildStats(events) {
  const urgent = events.filter((event) => event.status === "urgent").length;
  const deals = events.filter((event) => ["License-out", "M&A"].includes(event.category)).length;
  const clinical = events.filter((event) => event.category === "Clinical").length;
  const avgScore = events.length ? Math.round(events.reduce((sum, event) => sum + event.score, 0) / events.length) : 0;
  return { urgent, deals, clinical, avgScore };
}

async function serveStatic(req, res, url) {
  const requestedPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(staticRoot, safePath);
  const relativePath = path.relative(staticRoot, filePath);
  const allowed = ["index.html", "styles.css", "app.js", "favicon.ico"].includes(relativePath);
  if (relativePath.startsWith("..") || path.isAbsolute(relativePath) || !allowed) {
    text(res, 403, "Forbidden");
    return;
  }
  try {
    const data = await fs.readFile(filePath);
    res.writeHead(200, { "content-type": contentType(filePath) });
    res.end(data);
  } catch {
    text(res, 404, "Not found");
  }
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function text(res, status, payload) {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  res.end(payload);
}

function contentType(filePath) {
  const ext = path.extname(filePath);
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml"
  }[ext] || "application/octet-stream";
}
