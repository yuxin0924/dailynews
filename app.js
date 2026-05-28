const state = {
  events: [],
  sources: [],
  stats: {},
  category: "all",
  track: "all",
  minScore: 60,
  query: "",
  health: {}
};

const els = {
  storyList: document.querySelector("#storyList"),
  resultCount: document.querySelector("#resultCount"),
  categoryFilters: document.querySelector("#categoryFilters"),
  trackFilters: document.querySelector("#trackFilters"),
  scoreRange: document.querySelector("#scoreRange"),
  scoreValue: document.querySelector("#scoreValue"),
  searchInput: document.querySelector("#searchInput"),
  resetFilters: document.querySelector("#resetFilters"),
  scanButton: document.querySelector("#scanButton"),
  pushDigestCard: document.querySelector("#pushDigestCard"),
  pushDigestMarkdown: document.querySelector("#pushDigestMarkdown"),
  testWebhook: document.querySelector("#testWebhook"),
  sourceList: document.querySelector("#sourceList"),
  opsList: document.querySelector("#opsList"),
  manualForm: document.querySelector("#manualForm"),
  signalTotal: document.querySelector("#signalTotal"),
  statStack: document.querySelector("#statStack"),
  tickerTrack: document.querySelector("#tickerTrack"),
  toast: document.querySelector("#toast")
};

init();

async function init() {
  bindEvents();
  await Promise.all([loadHealth(), loadSources(), loadEvents()]);
  drawSignalCanvas();
  if (window.lucide) lucide.createIcons();
}

function bindEvents() {
  els.scoreRange.addEventListener("input", () => {
    state.minScore = Number(els.scoreRange.value);
    els.scoreValue.textContent = state.minScore;
    loadEvents();
  });

  els.searchInput.addEventListener("input", debounce(() => {
    state.query = els.searchInput.value;
    loadEvents();
  }, 220));

  els.resetFilters.addEventListener("click", () => {
    state.category = "all";
    state.track = "all";
    state.minScore = 60;
    state.query = "";
    els.scoreRange.value = 60;
    els.scoreValue.textContent = 60;
    els.searchInput.value = "";
    renderFilters();
    loadEvents();
  });

  els.scanButton.addEventListener("click", async () => {
    await withBusy(els.scanButton, "扫描中", async () => {
      const result = await api("/api/scan", {
        method: "POST",
        body: JSON.stringify({ pushDigest: false })
      });
      showToast(`扫描完成：新增 ${result.run.inserted} 条，抓取 ${result.run.found} 条`);
      await loadEvents();
      await loadRuns();
    });
  });

  els.pushDigestCard.addEventListener("click", async () => {
    await withBusy(els.pushDigestCard, "推送中", async () => {
      const query = new URLSearchParams(currentQuery()).toString();
      const result = await api("/api/push-digest", {
        method: "POST",
        body: JSON.stringify({ query, limit: 8, mode: "card" })
      });
      if (!result.skipped && !result.ok) throw new Error(feishuErrorMessage(result));
      showToast(result.skipped ? "未配置飞书 Webhook" : "飞书富文本卡片已发送");
    });
  });

  els.pushDigestMarkdown.addEventListener("click", async () => {
    await withBusy(els.pushDigestMarkdown, "推送中", async () => {
      const query = new URLSearchParams(currentQuery()).toString();
      const result = await api("/api/push-digest", {
        method: "POST",
        body: JSON.stringify({ query, limit: 8, mode: "markdown" })
      });
      if (!result.skipped && !result.ok) throw new Error(feishuErrorMessage(result));
      showToast(result.skipped ? "未配置飞书 Webhook" : "飞书 Markdown 已发送");
    });
  });

  els.testWebhook.addEventListener("click", async () => {
    await withBusy(els.testWebhook, "测试中", async () => {
      const result = await api("/api/webhook-test", { method: "POST", body: "{}" });
      if (!result.skipped && !result.ok) throw new Error(feishuErrorMessage(result));
      showToast(result.skipped ? "未配置飞书 Webhook" : "飞书测试消息已发送");
    });
  });

  els.manualForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(els.manualForm);
    const payload = Object.fromEntries(form.entries());
    await api("/api/events", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    els.manualForm.reset();
    showToast("已保存并完成规则分类");
    await loadEvents();
  });
}

async function loadHealth() {
  state.health = await api("/api/health");
  renderOps();
}

async function loadSources() {
  const data = await api("/api/sources");
  state.sources = data.sources;
  renderSources();
}

async function loadRuns() {
  const data = await api("/api/runs");
  renderOps(data.runs || []);
}

async function loadEvents() {
  const params = new URLSearchParams(currentQuery());
  const data = await api(`/api/events?${params}`);
  state.events = data.events;
  state.stats = data.stats || {};
  renderFilters();
  renderStats();
  renderTicker();
  renderStories();
  renderOps();
}

function currentQuery() {
  return {
    query: state.query,
    category: state.category,
    track: state.track,
    minScore: state.minScore
  };
}

function renderFilters() {
  const categories = ["all", ...unique(state.events.map((event) => event.category))];
  const tracks = ["all", ...unique(state.events.map((event) => event.track))];
  renderChips(els.categoryFilters, categories, state.category, "全部", (value) => {
    state.category = value;
    loadEvents();
  });
  renderChips(els.trackFilters, tracks, state.track, "全部", (value) => {
    state.track = value;
    loadEvents();
  });
}

function renderChips(container, values, activeValue, allLabel, onSelect) {
  container.innerHTML = values.map((value) => `
    <button class="chip ${value === activeValue ? "active" : ""}" type="button" data-value="${escapeAttr(value)}">
      ${value === "all" ? allLabel : escapeHtml(value)}
    </button>
  `).join("");
  container.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => onSelect(chip.dataset.value));
  });
}

function renderStats() {
  const stats = [
    ["Urgent", state.stats.urgent || 0],
    ["BD Deals", state.stats.deals || 0],
    ["Clinical", state.stats.clinical || 0],
    ["Heat Avg", state.stats.avgScore || 0]
  ];
  els.statStack.innerHTML = stats.map(([label, value]) => `
    <article>
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join("");
  els.signalTotal.textContent = state.events.length;
}

function renderTicker() {
  const items = state.events.slice(0, 8).map((event) => `
    <span class="ticker-item"><b>${escapeHtml(event.track)}</b>${escapeHtml(event.title)}</span>
  `).join("");
  els.tickerTrack.innerHTML = items ? items + items : "<span class=\"ticker-item\"><b>BioHarbor</b>等待扫描信号</span>";
}

function renderStories() {
  els.resultCount.textContent = `${state.events.length} 条`;
  if (!state.events.length) {
    els.storyList.innerHTML = "<div class=\"empty-state\">当前筛选下没有信号。</div>";
    return;
  }

  els.storyList.innerHTML = state.events.map((event) => `
    <article class="story">
      <div class="story-main">
        <div class="story-meta">
          <span class="tag ${event.category === "License-out" ? "deal" : ""}">${escapeHtml(event.category)}</span>
          <span class="tag hot">${escapeHtml(event.track)}</span>
          <span class="tag">${escapeHtml(event.status)}</span>
        </div>
        <h3>${escapeHtml(event.title)}</h3>
        <p>${escapeHtml(event.aiSummary || event.summary)}</p>
        <footer class="story-footer">
          <span><i data-lucide="radio"></i>${escapeHtml(event.source)}</span>
          <span><i data-lucide="activity"></i>${escapeHtml(event.impact)}</span>
          <span><i data-lucide="calendar-days"></i>${formatDate(event.publishedAt)}</span>
        </footer>
      </div>
      <div class="story-actions">
        <div class="score" style="--score:${Number(event.score) || 0}">
          <strong>${Number(event.score) || 0}</strong>
          <span>HEAT</span>
        </div>
        <button class="icon-button push-one" type="button" title="推送到飞书" aria-label="推送到飞书" data-id="${event.id}">
          <i data-lucide="send"></i>
        </button>
        ${event.link ? `<a class="icon-button" title="打开来源" aria-label="打开来源" href="${escapeAttr(event.link)}" target="_blank" rel="noreferrer"><i data-lucide="external-link"></i></a>` : ""}
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".push-one").forEach((button) => {
    button.addEventListener("click", async () => {
      await withBusy(button, "", async () => {
        const result = await api(`/api/events/${button.dataset.id}/push`, {
          method: "POST",
          body: JSON.stringify({ mode: "card" })
        });
        if (!result.skipped && !result.ok) throw new Error(feishuErrorMessage(result));
        showToast(result.skipped ? "未配置飞书 Webhook" : "已推送到飞书");
      });
    });
  });
  if (window.lucide) lucide.createIcons();
}

function renderSources() {
  const groups = groupBy(state.sources, "group");
  els.sourceList.innerHTML = Object.entries(groups).map(([group, sources]) => `
    <div class="source-group">
      <header>
        <strong>${escapeHtml(group)}</strong>
        <span>${sources.length}</span>
      </header>
      ${sources.map((source) => `
        <a href="${escapeAttr(source.url)}" target="_blank" rel="noreferrer">
          <span>${escapeHtml(source.name)}</span>
          <em>${source.access === "paid" ? "paid/manual" : source.type}</em>
        </a>
      `).join("")}
    </div>
  `).join("");
}

async function renderOps(runs = null) {
  const items = [
    ["Feishu", state.health.feishuConfigured ? "已配置" : "未配置"],
    ["AI enrichment", state.health.aiConfigured ? "已配置" : "规则模式"],
    ["Storage", "data/events.json"]
  ];
  els.opsList.innerHTML = items.map(([label, value]) => `
    <div class="ops-row">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `).join("");

  if (runs) {
    els.opsList.insertAdjacentHTML("beforeend", runs.slice(0, 3).map((run) => `
      <div class="ops-row run">
        <span>${formatDate(run.finishedAt)}</span>
        <strong>${run.inserted} new / ${run.found} found</strong>
      </div>
    `).join(""));
  }
}

function drawSignalCanvas() {
  const canvas = document.querySelector("#signalCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  function frame() {
    const nodes = [
      { x: 120, y: 286, label: "China biotech", color: "#d95f43" },
      { x: 260, y: 120, label: "MNC BD", color: "#0f7a6c" },
      { x: 420, y: 238, label: "Clinical", color: "#2f6fbd" },
      { x: 560, y: 126, label: "IR / SEC", color: "#c98b2c" },
      { x: 642, y: 306, label: "Patent", color: "#763f6e" }
    ];
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#101614";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    for (let x = 24; x < width; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 24; y < height; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    nodes.forEach((node, index) => {
      nodes.slice(index + 1).forEach((target) => {
        ctx.strokeStyle = "rgba(232, 238, 226, 0.18)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
      });
    });

    nodes.forEach((node, index) => {
      const pulse = 8 + Math.sin(Date.now() / 620 + index) * 4;
      ctx.fillStyle = `${node.color}55`;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 22 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = node.color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(247, 248, 241, 0.9)";
      ctx.font = "14px Noto Sans SC, sans-serif";
      ctx.fillText(node.label, node.x + 14, node.y + 5);
    });
    requestAnimationFrame(frame);
  }
  frame();
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "content-type": "application/json" },
    ...options
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `HTTP ${response.status}`);
  }
  return response.json();
}

async function withBusy(button, label, action) {
  const original = button.innerHTML;
  button.disabled = true;
  if (label) button.textContent = label;
  try {
    await action();
  } catch (error) {
    showToast(error.message || "操作失败");
  } finally {
    button.disabled = false;
    button.innerHTML = original;
    if (window.lucide) lucide.createIcons();
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function feishuErrorMessage(result) {
  if (result?.body?.msg) return `飞书返回错误：${result.body.msg}`;
  if (result?.body?.message) return `飞书返回错误：${result.body.message}`;
  return `飞书推送失败：HTTP ${result?.status || "unknown"}`;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort();
}

function groupBy(items, key) {
  return items.reduce((groups, item) => {
    const group = item[key] || "Other";
    groups[group] = groups[group] || [];
    groups[group].push(item);
    return groups;
  }, {});
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, "&#39;");
}
