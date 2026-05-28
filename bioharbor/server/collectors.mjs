import { analyzeSignal, enrichWithAi, stableId } from "./analyzer.mjs";
import { sourceCatalog } from "./sourceCatalog.mjs";

export async function runScan({ sourceIds = [], limit = 12 } = {}, env = process.env) {
  const selected = sourceCatalog
    .filter((source) => !sourceIds.length || sourceIds.includes(source.id))
    .filter((source) => source.access !== "paid")
    .filter((source) => source.type !== "manual")
    .slice(0, limit);

  const results = [];
  const errors = [];

  for (const source of selected) {
    try {
      const rawItems = await collectSource(source);
      for (const raw of rawItems.slice(0, 8)) {
        const signal = analyzeSignal(raw);
        results.push(await enrichWithAi(signal, env));
      }
    } catch (error) {
      errors.push({ sourceId: source.id, source: source.name, error: error.message });
    }
  }

  return { results, errors, scannedSources: selected.map((source) => source.id) };
}

async function collectSource(source) {
  if (source.type === "rss") return collectRss(source);
  if (source.type === "clinicaltrials") return collectClinicalTrials(source);
  if (source.type === "page") return collectPage(source);
  return [];
}

async function collectRss(source) {
  const xml = await fetchText(source.url);
  const itemBlocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map((match) => match[0]);
  return itemBlocks.map((block) => ({
    id: stableId(`${source.id}|${extractXml(block, "link") || extractXml(block, "title")}`),
    title: extractXml(block, "title"),
    summary: extractXml(block, "description"),
    link: extractXml(block, "link"),
    publishedAt: normalizeDate(extractXml(block, "pubDate")),
    sourceName: source.name,
    sourceGroup: source.group,
    sourceUrl: source.url,
    tags: source.focus
  })).filter((item) => item.title);
}

async function collectClinicalTrials(source) {
  const query = encodeURIComponent("(China OR Chinese) AND (ADC OR GLP-1 OR bispecific OR autoimmune OR cell therapy)");
  const url = `${source.url}?query.term=${query}&pageSize=20&format=json`;
  const data = await fetchJson(url);
  const studies = data?.studies || [];
  return studies.map((study) => {
    const protocol = study.protocolSection || {};
    const identification = protocol.identificationModule || {};
    const status = protocol.statusModule || {};
    const design = protocol.designModule || {};
    const conditions = protocol.conditionsModule || {};
    const interventions = protocol.armsInterventionsModule || {};
    const nctId = identification.nctId;
    const title = identification.briefTitle || identification.officialTitle || nctId;
    return {
      id: stableId(`${source.id}|${nctId}`),
      title,
      summary: [
        design.phases?.join(", "),
        conditions.conditions?.join(", "),
        interventions.interventions?.map((item) => item.name).join(", "),
        status.overallStatus
      ].filter(Boolean).join(" | "),
      link: nctId ? `https://clinicaltrials.gov/study/${nctId}` : source.url,
      publishedAt: status.studyFirstSubmitDate || status.lastUpdateSubmitDate || new Date().toISOString(),
      sourceName: source.name,
      sourceGroup: source.group,
      sourceUrl: source.url,
      tags: source.focus
    };
  }).filter((item) => item.title);
}

async function collectPage(source) {
  const html = await fetchText(source.url);
  const title = extractTag(html, "title") || source.name;
  const description = extractMetaDescription(html) || `Snapshot captured from ${source.name}.`;
  return [{
    id: stableId(`${source.id}|${title}`),
    title,
    summary: description,
    link: source.url,
    publishedAt: new Date().toISOString(),
    sourceName: source.name,
    sourceGroup: source.group,
    sourceUrl: source.url,
    tags: source.focus
  }];
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "user-agent": "BioHarbor/0.2 (+local intelligence monitor)"
      }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url) {
  return JSON.parse(await fetchText(url));
}

function extractXml(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!match) return "";
  return decode(match[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim());
}

function extractTag(html, tag) {
  const match = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? decode(stripHtml(match[1])) : "";
}

function extractMetaDescription(html) {
  const match = html.match(/<meta\s+(?:name=["']description["']|property=["']og:description["'])\s+content=["']([^"']+)["']/i)
    || html.match(/<meta\s+content=["']([^"']+)["']\s+(?:name=["']description["']|property=["']og:description["'])/i);
  return match ? decode(match[1]) : "";
}

function stripHtml(value) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function decode(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function normalizeDate(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}
