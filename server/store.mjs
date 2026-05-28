import fs from "node:fs/promises";
import path from "node:path";
import { seedEvents } from "./analyzer.mjs";

const dataDir = path.resolve("data");
const eventsPath = path.join(dataDir, "events.json");
const runsPath = path.join(dataDir, "runs.json");

export async function ensureStore() {
  await fs.mkdir(dataDir, { recursive: true });
  await ensureJson(eventsPath, seedEvents());
  await ensureJson(runsPath, []);
}

export async function readEvents() {
  await ensureStore();
  return readJson(eventsPath, []);
}

export async function writeEvents(events) {
  await writeJson(eventsPath, events);
}

export async function upsertEvents(incoming) {
  const current = await readEvents();
  const byId = new Map(current.map((event) => [event.id, event]));
  for (const event of incoming) {
    byId.set(event.id, { ...byId.get(event.id), ...event });
  }
  const merged = [...byId.values()].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  await writeEvents(merged);
  return {
    inserted: incoming.filter((event) => !current.some((existing) => existing.id === event.id)).length,
    total: merged.length,
    events: merged
  };
}

export async function readRuns() {
  await ensureStore();
  return readJson(runsPath, []);
}

export async function appendRun(run) {
  const runs = await readRuns();
  runs.unshift(run);
  await writeJson(runsPath, runs.slice(0, 100));
}

async function ensureJson(filePath, fallback) {
  try {
    await fs.access(filePath);
  } catch {
    await writeJson(filePath, fallback);
  }
}

async function readJson(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, value) {
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(tempPath, filePath);
}
