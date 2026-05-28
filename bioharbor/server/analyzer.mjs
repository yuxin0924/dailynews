import crypto from "node:crypto";

const rules = [
  { category: "License-out", score: 96, words: ["license", "licensing", "out-license", "upfront", "milestone", "royalty", "collaboration", "partnership"] },
  { category: "M&A", score: 94, words: ["acquire", "acquisition", "merger", "takeover", "buyout"] },
  { category: "Clinical", score: 88, words: ["phase 1", "phase i", "phase 2", "phase ii", "phase 3", "phase iii", "orr", "pfs", "os", "biomarker", "poster", "abstract"] },
  { category: "Pipeline", score: 84, words: ["pipeline", "discontinue", "discontinued", "terminated", "phase change", "new indication", "priority"] },
  { category: "Regulatory", score: 82, words: ["fda", "ema", "nmpa", "approval", "btd", "nda", "bla", "ind", "crl"] },
  { category: "Financing", score: 76, words: ["financing", "ipo", "series", "funding", "public offering"] },
  { category: "Executive move", score: 72, words: ["appoints", "appointed", "ceo", "cfo", "cmo", "chief", "executive"] },
  { category: "Patent", score: 70, words: ["patent", "wipo", "patentscope", "formulation", "sequence", "glycosylation", "purification"] }
];

const trackRules = [
  { track: "ADC", words: ["adc", "antibody-drug", "payload", "linker", "topoisomerase"] },
  { track: "GLP-1", words: ["glp-1", "glp1", "obesity", "mash", "nash", "incretin"] },
  { track: "IO", words: ["pd-1", "pd-l1", "ctla", "tigit", "lag-3", "immuno-oncology", "checkpoint"] },
  { track: "Cell therapy", words: ["car-t", "cell therapy", "tcr", "nk cell", "allogeneic"] },
  { track: "Bispecific", words: ["bispecific", "dual antibody", "cd3", "t cell engager"] },
  { track: "Autoimmune", words: ["autoimmune", "tl1a", "btK", "fcrn", "complement", "inflammation", "ibd"] },
  { track: "Patent", words: ["patent", "sequence", "formulation", "purification", "glycosylation"] },
  { track: "Regulatory", words: ["fda", "ema", "nmpa", "regulatory", "approval", "ind", "bla", "nda"] }
];

const chinaSignals = ["china", "chinese", "shanghai", "beijing", "suzhou", "hangzhou", "hong kong", "nanjing"];

export function stableId(input) {
  return crypto.createHash("sha1").update(input).digest("hex").slice(0, 16);
}

export function analyzeSignal(raw) {
  const title = stripHtml(String(raw.title || "")).trim();
  const summary = stripHtml(String(raw.summary || raw.description || "")).slice(0, 520);
  const text = `${title} ${summary} ${raw.sourceName || ""}`.toLowerCase();
  const matchedRule = rules.find((rule) => rule.words.some((word) => text.includes(word))) || {
    category: "Pipeline",
    score: 62,
    words: []
  };
  const matchedTrack = trackRules.find((rule) => rule.words.some((word) => text.includes(word))) || {
    track: "General"
  };
  const isChina = chinaSignals.some((word) => text.includes(word));
  const isDeal = ["License-out", "M&A"].includes(matchedRule.category);
  const score = Math.min(99, matchedRule.score + (isChina && isDeal ? 3 : 0) + (raw.sourceGroup === "Company Pipeline" ? 2 : 0));

  return {
    id: raw.id || stableId(`${raw.link || ""}|${title}|${raw.sourceName || ""}`),
    title: title || "Untitled signal",
    summary: summary || "No summary captured yet.",
    category: matchedRule.category,
    track: matchedTrack.track,
    source: raw.sourceName || raw.source || "Unknown source",
    sourceGroup: raw.sourceGroup || "Unclassified",
    sourceUrl: raw.sourceUrl || raw.link || "",
    link: raw.link || raw.sourceUrl || "",
    company: raw.company || inferCompany(text),
    region: isChina ? "China / Global" : "Global",
    score,
    status: score >= 88 ? "urgent" : score >= 76 ? "watch" : "normal",
    impact: impactFor(matchedRule.category, matchedTrack.track, score),
    tags: [...new Set([matchedRule.category, matchedTrack.track, ...(raw.tags || [])].filter(Boolean))],
    publishedAt: raw.publishedAt || new Date().toISOString(),
    capturedAt: new Date().toISOString()
  };
}

export async function enrichWithAi(signal, env = process.env) {
  if (!env.AI_API_KEY || !env.AI_BASE_URL) return signal;

  try {
    const response = await fetch(env.AI_BASE_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.AI_API_KEY}`
      },
      body: JSON.stringify({
        model: env.AI_MODEL || "default",
        messages: [
          {
            role: "system",
            content: "You extract biopharma BD intelligence. Return compact JSON only."
          },
          {
            role: "user",
            content: JSON.stringify({
              task: "Summarize signal, classify event type, identify deal terms if present, and explain BD relevance in Chinese.",
              signal
            })
          }
        ],
        temperature: 0.2
      })
    });

    if (!response.ok) return signal;
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || data?.output_text;
    if (!content) return signal;
    const parsed = JSON.parse(content);
    return {
      ...signal,
      aiSummary: parsed.summary_zh || parsed.summary || signal.aiSummary,
      dealTerms: parsed.deal_terms || signal.dealTerms,
      bdRelevance: parsed.bd_relevance || signal.bdRelevance,
      category: parsed.category || signal.category,
      track: parsed.track || signal.track,
      score: Number(parsed.score || signal.score)
    };
  } catch {
    return signal;
  }
}

export function seedEvents() {
  return [
    analyzeSignal({
      title: "China biotech ADC out-licensing remains hot as MNCs seek differentiated payload and linker platforms",
      summary: "Multiple pharma oncology portfolios continue to prioritize ADC combinations, safety window, bystander effect, and global CMC readiness.",
      sourceName: "BioHarbor Seed",
      sourceGroup: "BD News",
      link: "https://example.com/adc-license-out",
      tags: ["China biotech", "ADC"]
    }),
    analyzeSignal({
      title: "GLP-1 competition moves toward combination therapy across obesity, MASH and cardiometabolic readouts",
      summary: "BD attention is shifting from single target valuation to oral delivery, long acting modalities and evidence that supports broader metabolic indications.",
      sourceName: "BioHarbor Seed",
      sourceGroup: "Pipeline",
      link: "https://example.com/glp1-pipeline",
      tags: ["GLP-1"]
    }),
    analyzeSignal({
      title: "Autoimmune becomes a pipeline gap for large pharma as TL1A, BTK, FcRn and complement remain active",
      summary: "MNCs continue to search for mid and late stage assets with indication expansion potential and credible competitive differentiation.",
      sourceName: "BioHarbor Seed",
      sourceGroup: "IR",
      link: "https://example.com/autoimmune-mnc",
      tags: ["Autoimmune", "MNC Strategy"]
    }),
    analyzeSignal({
      title: "ASCO and ESMO windows highlight early IO combinations beyond PD-1",
      summary: "Key readouts to monitor include ORR durability, PFS curve separation, biomarker subgroups and manageable toxicity in combination settings.",
      sourceName: "BioHarbor Seed",
      sourceGroup: "Conference",
      link: "https://example.com/io-conference",
      tags: ["IO", "Conference"]
    }),
    analyzeSignal({
      title: "Patent families reveal formulation, antibody sequence and CMC strategy before press releases",
      summary: "Sequence claims, high concentration formulation, glycosylation control and purification process changes can surface early platform signals.",
      sourceName: "BioHarbor Seed",
      sourceGroup: "Patent",
      link: "https://example.com/patent-platform",
      tags: ["Patent", "CMC"]
    })
  ];
}

function inferCompany(text) {
  const companies = ["roche", "novartis", "astrazeneca", "merck", "pfizer", "bms", "sanofi", "gsk", "abbvie"];
  const match = companies.find((company) => text.includes(company));
  if (!match) return "";
  if (match === "bms") return "BMS";
  if (match === "gsk") return "GSK";
  return match[0].toUpperCase() + match.slice(1);
}

function impactFor(category, track, score) {
  if (category === "License-out") return "BD priority";
  if (category === "M&A") return "Strategic transaction";
  if (category === "Clinical") return "Data catalyst";
  if (category === "Pipeline") return score > 80 ? "Pipeline shift" : "Watchlist";
  if (category === "Regulatory") return "Registration signal";
  if (track === "Patent") return "Early technical signal";
  return "Market signal";
}

function stripHtml(value) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}
