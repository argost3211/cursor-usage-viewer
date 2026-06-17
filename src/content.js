(function initCursorUsageViewer() {
  "use strict";

  if (!globalThis.CursorUsage) {
    return;
  }
  if (globalThis.__cursorUsageViewerContentLoaded) {
    return;
  }
  globalThis.__cursorUsageViewerContentLoaded = true;

  const Usage = globalThis.CursorUsage;
  const STORAGE_KEY = "cursorUsageViewerRows";
  const ROOT_ID = "cursor-usage-viewer-root";
  const state = {
    rows: [],
    isScanning: false,
    initialized: false
  };

  function isUsagePage() {
    return /\/dashboard\/usage\/?$/.test(location.pathname);
  }

  function getRoot() {
    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement("div");
      root.id = ROOT_ID;
      document.documentElement.appendChild(root);
    }
    return root;
  }

  function setStatus(text, tone = "normal") {
    const status = document.querySelector(`#${ROOT_ID} [data-cuv-status]`);
    if (status) {
      status.textContent = text;
      status.dataset.tone = tone;
    }
  }

  function toDateInput(timestamp) {
    if (!timestamp) {
      return "";
    }
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getStoredKey() {
    return `${location.origin}${location.pathname}`;
  }

  async function saveRows() {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEY]: {
          page: getStoredKey(),
          savedAt: Date.now(),
          rows: state.rows
        }
      });
    } catch (error) {
      setStatus("Не смог сохранить кэш в chrome.storage.", "error");
    }
  }

  async function loadRows() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      const stored = result?.[STORAGE_KEY];
      if (stored?.page === getStoredKey() && Array.isArray(stored.rows)) {
        state.rows = Usage.mergeRows(state.rows, stored.rows);
      }
    } catch (error) {
      setStatus("Не смог прочитать кэш chrome.storage.", "error");
    }
  }

  function collectVisibleRows() {
    const visibleRows = Usage.collectRowsFromDocument(document);
    state.rows = Usage.mergeRows(state.rows, visibleRows);
    if (visibleRows.length) {
      saveRows();
    }
    return visibleRows;
  }

  function getFilters() {
    const root = getRoot();
    syncControls({ clamp: false });
    const range = Usage.dateInputToRange(
      root.querySelector("[data-cuv-start]")?.value,
      root.querySelector("[data-cuv-end]")?.value
    );
    return {
      start: range.start,
      end: range.end,
      model: root.querySelector("[data-cuv-model]")?.value || ""
    };
  }

  function setDateRange(start, end) {
    const root = getRoot();
    const startInput = root.querySelector("[data-cuv-start]");
    const endInput = root.querySelector("[data-cuv-end]");
    if (startInput) {
      startInput.value = start ? toDateInput(start) : "";
    }
    if (endInput) {
      endInput.value = end ? toDateInput(end) : "";
    }
    syncControls({ clamp: true });
    render();
  }

  function setQuickRange(days) {
    if (!state.rows.length) {
      collectVisibleRows();
    }
    if (!state.rows.length) {
      setStatus("Не нашел строк Usage на текущей странице.", "error");
      return;
    }

    if (days === "all") {
      const timestamps = state.rows.map((row) => row.timestamp);
      setDateRange(Math.min(...timestamps), Math.max(...timestamps));
      return;
    }

    const latest = Math.max(...state.rows.map((row) => row.timestamp));
    const start = latest - (days - 1) * 24 * 60 * 60 * 1000;
    setDateRange(start, latest);
  }

  function render() {
    const root = getRoot();
    const elements = getPanelElements(root);
    if (!elements) {
      return;
    }

    syncControls({ clamp: false });
    const aggregate = Usage.aggregateRows(state.rows, getFilters());
    const groupsHtml = aggregate.groups.length
      ? aggregate.groups.map((group) => `
          <tr>
            <td class="cuv-model">${escapeHtml(group.model)}</td>
            <td>${group.rows.toLocaleString("ru-RU")}</td>
            <td>${Usage.formatTokens(group.tokens)}</td>
            <td>${Usage.formatMoney(group.cost)}</td>
            <td>${Usage.formatDate(group.firstTimestamp)} - ${Usage.formatDate(group.lastTimestamp)}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="5">Нет строк для выбранного периода.</td></tr>`;

    elements.totalRows.textContent = aggregate.rows.toLocaleString("ru-RU");
    elements.totalTokens.textContent = Usage.formatTokens(aggregate.tokens);
    elements.totalCost.textContent = Usage.formatMoney(aggregate.cost);
    elements.table.innerHTML = groupsHtml;
    elements.cacheCount.textContent = `${state.rows.length.toLocaleString("ru-RU")} строк в кэше`;
  }

  function getPanelElements(root = getRoot()) {
    const elements = {
      totalRows: root.querySelector("[data-cuv-total-rows]"),
      totalTokens: root.querySelector("[data-cuv-total-tokens]"),
      totalCost: root.querySelector("[data-cuv-total-cost]"),
      table: root.querySelector("[data-cuv-table]"),
      cacheCount: root.querySelector("[data-cuv-cache-count]")
    };

    return Object.values(elements).every(Boolean) ? elements : null;
  }

  function getDataBounds() {
    const timestamps = state.rows.map((row) => row.timestamp).filter(Number.isFinite);
    if (!timestamps.length) {
      return null;
    }
    return {
      min: Math.min(...timestamps),
      max: Math.max(...timestamps),
      minInput: toDateInput(Math.min(...timestamps)),
      maxInput: toDateInput(Math.max(...timestamps))
    };
  }

  function getModelList() {
    return Array.from(new Set(state.rows.map((row) => row.model).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }

  function syncControls(options = {}) {
    const { fillMissing = false, clamp = false } = options;
    const root = document.getElementById(ROOT_ID);
    if (!root) {
      return;
    }

    const startInput = root.querySelector("[data-cuv-start]");
    const endInput = root.querySelector("[data-cuv-end]");
    const modelList = root.querySelector("[data-cuv-models]");
    const bounds = getDataBounds();

    if (modelList) {
      const selected = root.querySelector("[data-cuv-model]")?.value || "";
      modelList.innerHTML = getModelList()
        .map((model) => `<option value="${escapeHtml(model)}"${model === selected ? " selected" : ""}></option>`)
        .join("");
    }

    if (!bounds || !startInput || !endInput) {
      return;
    }

    startInput.min = bounds.minInput;
    startInput.max = bounds.maxInput;
    endInput.min = bounds.minInput;
    endInput.max = bounds.maxInput;

    const resolved = Usage.resolveDateRangeControls({
      startValue: startInput.value,
      endValue: endInput.value,
      minValue: bounds.minInput,
      maxValue: bounds.maxInput,
      fillMissing,
      clamp
    });
    startInput.value = resolved.start;
    endInput.value = resolved.end;
  }

  function commitDateInputs() {
    syncControls({ clamp: true });
    render();
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function ensureDefaults() {
    syncControls({ fillMissing: true, clamp: true });
  }

  async function openPanel() {
    if (!isUsagePage()) {
      throw new Error("Open Cursor Usage page first.");
    }

    const root = getRoot();
    root.innerHTML = `
      <section class="cuv-panel" aria-label="Cursor Usage Viewer">
        <header class="cuv-header">
          <div>
            <h2 class="cuv-title">Cursor Usage Viewer</h2>
            <p class="cuv-subtitle">Группировка токенов и стоимости по моделям за выбранный период.</p>
          </div>
          <button class="cuv-close" type="button" title="Закрыть" aria-label="Закрыть">×</button>
        </header>

        <div class="cuv-controls">
          <div class="cuv-field">
            <label for="cuv-start">С</label>
            <input id="cuv-start" data-cuv-start type="date">
          </div>
          <div class="cuv-field">
            <label for="cuv-end">По</label>
            <input id="cuv-end" data-cuv-end type="date">
          </div>
          <div class="cuv-field cuv-field-wide">
            <label for="cuv-model">Модель</label>
            <input id="cuv-model" data-cuv-model type="search" list="cuv-models" placeholder="Все модели">
            <datalist id="cuv-models" data-cuv-models></datalist>
          </div>
        </div>

        <div class="cuv-quick" aria-label="Быстрый выбор периода">
          <button class="cuv-chip" data-cuv-days="1" type="button">Сегодня</button>
          <button class="cuv-chip" data-cuv-days="7" type="button">7 дней</button>
          <button class="cuv-chip" data-cuv-days="30" type="button">30 дней</button>
          <button class="cuv-chip" data-cuv-days="all" type="button">Все</button>
        </div>

        <div class="cuv-actions">
          <button class="cuv-button" data-cuv-refresh type="button">Обновить видимые</button>
          <button class="cuv-button cuv-button-secondary" data-cuv-scan type="button">Сканировать все страницы</button>
          <button class="cuv-button cuv-button-secondary" data-cuv-export type="button">CSV</button>
          <button class="cuv-button cuv-button-secondary" data-cuv-clear type="button">Очистить кэш</button>
        </div>

        <div class="cuv-summary">
          <div class="cuv-metric">
            <div class="cuv-metric-label">Запросов</div>
            <div class="cuv-metric-value" data-cuv-total-rows>0</div>
          </div>
          <div class="cuv-metric">
            <div class="cuv-metric-label">Токенов</div>
            <div class="cuv-metric-value" data-cuv-total-tokens>0</div>
          </div>
          <div class="cuv-metric">
            <div class="cuv-metric-label">Стоимость</div>
            <div class="cuv-metric-value" data-cuv-total-cost>$0,00</div>
          </div>
        </div>

        <div class="cuv-table-wrap">
          <table class="cuv-table">
            <thead>
              <tr>
                <th>Модель</th>
                <th>Запросы</th>
                <th>Токены</th>
                <th>Стоимость</th>
                <th>Период</th>
              </tr>
            </thead>
            <tbody data-cuv-table></tbody>
          </table>
        </div>

        <div class="cuv-footer">
          <span class="cuv-cache" data-cuv-cache-count>0 строк в кэше</span>
          <span class="cuv-status" data-cuv-status></span>
        </div>
      </section>
    `;

    root.querySelector(".cuv-close").addEventListener("click", () => root.remove());
    root.querySelector("[data-cuv-refresh]").addEventListener("click", () => {
      const count = collectVisibleRows().length;
      ensureDefaults();
      render();
      setStatus(`Добавил ${count.toLocaleString("ru-RU")} видимых строк.`, "success");
    });
    root.querySelector("[data-cuv-scan]").addEventListener("click", scanAllPages);
    root.querySelector("[data-cuv-export]").addEventListener("click", exportCsv);
    root.querySelector("[data-cuv-clear]").addEventListener("click", async () => {
      state.rows = Usage.collectRowsFromDocument(document);
      await saveRows();
      ensureDefaults();
      render();
      setStatus("Кэш очищен, оставлены только текущие видимые строки.", "success");
    });
    root.querySelectorAll("[data-cuv-start], [data-cuv-end], [data-cuv-model]").forEach((input) => {
      input.addEventListener("input", render);
    });
    root.querySelectorAll("[data-cuv-start], [data-cuv-end]").forEach((input) => {
      input.addEventListener("change", commitDateInputs);
      input.addEventListener("blur", commitDateInputs);
    });
    root.querySelectorAll("[data-cuv-days]").forEach((button) => {
      button.addEventListener("click", () => {
        const value = button.dataset.cuvDays;
        setQuickRange(value === "all" ? "all" : Number.parseInt(value, 10));
      });
    });

    await loadRows();
    collectVisibleRows();
    ensureDefaults();
    render();
    setStatus("Готово. Для полной суммы нажмите сканирование всех страниц.", "success");
  }

  function getPageInfo() {
    const pageLabel = Array.from(document.querySelectorAll("span"))
      .map((node) => node.textContent?.trim() || "")
      .find((text) => /^\d+\s*\/\s*\d+$/.test(text));
    const match = pageLabel?.match(/^(\d+)\s*\/\s*(\d+)$/);
    return match ? { current: Number.parseInt(match[1], 10), total: Number.parseInt(match[2], 10) } : null;
  }

  function getPaginationButton(name) {
    return document.querySelector(`button[aria-label="${name}"]`);
  }

  function isButtonDisabled(button) {
    return !button || button.disabled || button.getAttribute("aria-disabled") === "true";
  }

  function firstRowSignature() {
    return Usage.collectRowsFromDocument(document)[0]?.key || "";
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function waitForPageChange(previousSignature) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < 5000) {
      await wait(200);
      const nextSignature = firstRowSignature();
      if (nextSignature && nextSignature !== previousSignature) {
        return;
      }
    }
  }

  async function moveToFirstPage() {
    let guard = 0;
    while (guard < 100) {
      const prev = getPaginationButton("Previous page");
      if (isButtonDisabled(prev)) {
        return;
      }
      const signature = firstRowSignature();
      prev.click();
      await waitForPageChange(signature);
      guard += 1;
    }
  }

  async function scanAllPages() {
    if (state.isScanning) {
      return;
    }

    state.isScanning = true;
    const root = getRoot();
    const scanButton = root.querySelector("[data-cuv-scan]");
    if (scanButton) {
      scanButton.disabled = true;
    }

    try {
      setStatus("Перехожу к первой странице...");
      await moveToFirstPage();

      let pages = 0;
      let added = 0;
      while (pages < 100) {
        const visibleRows = collectVisibleRows();
        added += visibleRows.length;
        pages += 1;
        ensureDefaults();
        render();

        const info = getPageInfo();
        setStatus(`Сканирую страницу ${info?.current || pages}${info?.total ? ` / ${info.total}` : ""}...`);

        const next = getPaginationButton("Next page");
        if (isButtonDisabled(next)) {
          break;
        }

        const signature = firstRowSignature();
        next.click();
        await waitForPageChange(signature);
      }

      await saveRows();
      ensureDefaults();
      render();
      setStatus(`Сканирование завершено: ${state.rows.length.toLocaleString("ru-RU")} уникальных строк.`, "success");
    } catch (error) {
      setStatus(`Сканирование остановлено: ${error.message}`, "error");
    } finally {
      state.isScanning = false;
      if (scanButton) {
        scanButton.disabled = false;
      }
    }
  }

  function exportCsv() {
    const { start, end, model } = getFilters();
    const filtered = state.rows.filter((row) => {
      if (start != null && row.timestamp < start) {
        return false;
      }
      if (end != null && row.timestamp > end) {
        return false;
      }
      return !model || row.model.toLowerCase().includes(model.toLowerCase());
    });

    const header = ["date", "user", "kind", "model", "tokens", "cost"];
    const lines = [header.join(",")].concat(filtered.map((row) => [
      row.date,
      row.user,
      row.kind,
      row.model,
      Math.round(row.tokens),
      row.cost.toFixed(6)
    ].map(csvCell).join(",")));

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cursor-usage-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus(`Экспортировано ${filtered.length.toLocaleString("ru-RU")} строк.`, "success");
  }

  function csvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  const refreshFromMutations = debounce(() => {
    const root = document.getElementById(ROOT_ID);
    if (!root || state.isScanning) {
      return;
    }
    const countBefore = state.rows.length;
    collectVisibleRows();
    if (state.rows.length !== countBefore) {
      ensureDefaults();
      render();
      setStatus(`Обнаружил новые строки: ${state.rows.length.toLocaleString("ru-RU")} в кэше.`, "success");
    }
  }, 700);

  function startObserver() {
    if (state.initialized) {
      return;
    }

    state.initialized = true;
    const observer = new MutationObserver(refreshFromMutations);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "CURSOR_USAGE_OPEN_PANEL") {
      openPanel().then(() => sendResponse({ ok: true })).catch((error) => sendResponse({ ok: false, error: error.message }));
      return true;
    }
    if (message?.type === "CURSOR_USAGE_SCAN_ALL") {
      openPanel()
        .then(scanAllPages)
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, error: error.message }));
      return true;
    }
    return false;
  });

  if (isUsagePage()) {
    startObserver();
  }
})();
