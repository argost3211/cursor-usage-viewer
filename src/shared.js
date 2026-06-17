(function attachCursorUsage(global) {
  "use strict";

  const MONTHS = {
    jan: 0,
    january: 0,
    "янв": 0,
    "января": 0,
    feb: 1,
    february: 1,
    "фев": 1,
    "февраля": 1,
    mar: 2,
    march: 2,
    "мар": 2,
    "марта": 2,
    apr: 3,
    april: 3,
    "апр": 3,
    "апреля": 3,
    may: 4,
    "мая": 4,
    jun: 5,
    june: 5,
    "июн": 5,
    "июня": 5,
    jul: 6,
    july: 6,
    "июл": 6,
    "июля": 6,
    aug: 7,
    august: 7,
    "авг": 7,
    "августа": 7,
    sep: 8,
    sept: 8,
    september: 8,
    "сен": 8,
    "сентября": 8,
    oct: 9,
    october: 9,
    "окт": 9,
    "октября": 9,
    nov: 10,
    november: 10,
    "ноя": 10,
    "ноября": 10,
    dec: 11,
    december: 11,
    "дек": 11,
    "декабря": 11
  };

  function textOf(node) {
    return (node?.textContent || "").replace(/\u00a0/g, " ").trim();
  }

  function normalizeSpaces(value) {
    return String(value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }

  function parseNumber(value) {
    const raw = normalizeSpaces(value).toLowerCase();
    if (!raw) {
      return 0;
    }

    let multiplier = 1;
    if (/(тыс|тысяч|k)\.?/.test(raw)) {
      multiplier = 1000;
    } else if (/(млн|million|m)\.?/.test(raw)) {
      multiplier = 1000000;
    }

    const match = raw.match(/-?[\d\s.,]+/);
    if (!match) {
      return 0;
    }

    let numeric = match[0].replace(/\s/g, "");
    const lastComma = numeric.lastIndexOf(",");
    const lastDot = numeric.lastIndexOf(".");
    if (lastComma > lastDot) {
      numeric = numeric.replace(/\./g, "").replace(",", ".");
    } else {
      numeric = numeric.replace(/,/g, "");
    }

    const parsed = Number.parseFloat(numeric);
    return Number.isFinite(parsed) ? parsed * multiplier : 0;
  }

  function parseMoney(value) {
    return parseNumber(String(value || "").replace(/\$/g, ""));
  }

  function parseTimezoneOffset(zone) {
    if (!zone) {
      return null;
    }

    const match = String(zone).trim().match(/^GMT\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i);
    if (!match) {
      return null;
    }

    const sign = match[1] === "+" ? 1 : -1;
    const hours = Number.parseInt(match[2], 10);
    const minutes = Number.parseInt(match[3] || "0", 10);
    return sign * (hours * 60 + minutes);
  }

  function makeDateTimestamp(year, month, day, hour, minute, second, zone) {
    if (month == null) {
      return null;
    }

    const offset = parseTimezoneOffset(zone);
    const utc = Date.UTC(year, month, day, hour, minute, second || 0);
    return Number.isFinite(offset) ? utc - offset * 60000 : utc;
  }

  function parseCursorDate(value, fallbackYear = new Date().getFullYear()) {
    const raw = normalizeSpaces(value).replace(/,\s*$/, "");
    if (!raw) {
      return null;
    }

    const full = raw.match(/^([A-Za-zА-Яа-яёЁ.]+)\s+(\d{1,2}),\s+(\d{4}),\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\s*(GMT\s*[+-]\s*\d{1,2}(?::?\d{2})?)?$/i);
    if (full) {
      const month = MONTHS[full[1].replace(".", "").toLowerCase()];
      let hour = Number.parseInt(full[4], 10);
      const ampm = full[7]?.toUpperCase();
      if (ampm === "PM" && hour < 12) {
        hour += 12;
      } else if (ampm === "AM" && hour === 12) {
        hour = 0;
      }

      return makeDateTimestamp(
        Number.parseInt(full[3], 10),
        month,
        Number.parseInt(full[2], 10),
        hour,
        Number.parseInt(full[5], 10),
        Number.parseInt(full[6] || "0", 10),
        full[8]
      );
    }

    const compact = raw.match(/^([A-Za-zА-Яа-яёЁ.]+)\s+(\d{1,2}),?\s+(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (compact) {
      const month = MONTHS[compact[1].replace(".", "").toLowerCase()];
      let hour = Number.parseInt(compact[3], 10);
      const ampm = compact[5]?.toUpperCase();
      if (ampm === "PM" && hour < 12) {
        hour += 12;
      } else if (ampm === "AM" && hour === 12) {
        hour = 0;
      }
      return makeDateTimestamp(fallbackYear, month, Number.parseInt(compact[2], 10), hour, Number.parseInt(compact[4], 10), 0);
    }

    const native = Date.parse(raw);
    return Number.isFinite(native) ? native : null;
  }

  function getCostText(cell) {
    const titled = cell?.querySelector?.("[title*='$'], [title*='₽'], [title*='€']");
    if (titled?.getAttribute("title")) {
      return titled.getAttribute("title");
    }

    if (cell?.getAttribute?.("title")) {
      return cell.getAttribute("title");
    }

    return textOf(cell);
  }

  function parseUsageRow(row, fallbackYear) {
    const cells = Array.from(row.querySelectorAll?.('[role="cell"]') || []);
    if (cells.length < 6) {
      return null;
    }

    const dateNode = cells[0].querySelector("[title]") || cells[0];
    const titleDate = dateNode.getAttribute?.("title");
    const dateText = titleDate || textOf(cells[0]);
    const timestamp = parseCursorDate(dateText, fallbackYear);
    const modelNode = cells[3].querySelector("[title]") || cells[3];
    const model = normalizeSpaces(modelNode.getAttribute?.("title") || textOf(cells[3]));
    const tokens = parseNumber(textOf(cells[4]));
    const cost = parseMoney(getCostText(cells[5]));

    if (!timestamp || !model || !tokens) {
      return null;
    }

    const rowData = {
      timestamp,
      date: new Date(timestamp).toISOString(),
      dateLabel: normalizeSpaces(textOf(cells[0])),
      user: normalizeSpaces(textOf(cells[1])),
      kind: normalizeSpaces(textOf(cells[2])),
      model,
      tokens,
      cost,
      costLabel: normalizeSpaces(getCostText(cells[5]))
    };

    rowData.key = [
      Math.round(rowData.timestamp / 1000),
      rowData.user,
      rowData.kind,
      rowData.model,
      Math.round(rowData.tokens),
      rowData.cost.toFixed(6)
    ].join("|");
    return rowData;
  }

  function collectRowsFromDocument(doc = global.document) {
    const fallbackYear = new Date().getFullYear();
    return Array.from(doc.querySelectorAll('[role="row"]'))
      .map((row) => parseUsageRow(row, fallbackYear))
      .filter(Boolean);
  }

  function dateInputToRange(startValue, endValue) {
    const start = startValue ? new Date(`${startValue}T00:00:00`).getTime() : null;
    const end = endValue ? new Date(`${endValue}T23:59:59.999`).getTime() : null;
    return { start, end };
  }

  function isCompleteDateInput(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
  }

  function clampDateInputValue(value, minValue, maxValue) {
    if (!isCompleteDateInput(value)) {
      return value || "";
    }
    if (minValue && value < minValue) {
      return minValue;
    }
    if (maxValue && value > maxValue) {
      return maxValue;
    }
    return value;
  }

  function normalizeDateRangeValues(startValue, endValue, minValue, maxValue) {
    let start = clampDateInputValue(startValue, minValue, maxValue);
    let end = clampDateInputValue(endValue, minValue, maxValue);
    if (isCompleteDateInput(start) && isCompleteDateInput(end) && start > end) {
      start = end;
    }
    return { start, end };
  }

  function resolveDateRangeControls(options = {}) {
    const {
      startValue = "",
      endValue = "",
      minValue = "",
      maxValue = "",
      fillMissing = false,
      clamp = false
    } = options;

    let start = startValue || "";
    let end = endValue || "";

    if (fillMissing) {
      start = start || minValue || "";
      end = end || maxValue || "";
    }

    if (clamp) {
      return normalizeDateRangeValues(start, end, minValue, maxValue);
    }

    return { start, end };
  }

  function aggregateRows(rows, filters = {}) {
    const modelNeedle = normalizeSpaces(filters.model || "").toLowerCase();
    const start = filters.start ?? null;
    const end = filters.end ?? null;
    const groups = new Map();
    let includedRows = 0;
    let tokens = 0;
    let cost = 0;

    for (const row of rows) {
      if (start != null && row.timestamp < start) {
        continue;
      }
      if (end != null && row.timestamp > end) {
        continue;
      }
      if (modelNeedle && !row.model.toLowerCase().includes(modelNeedle)) {
        continue;
      }

      const current = groups.get(row.model) || {
        model: row.model,
        rows: 0,
        tokens: 0,
        cost: 0,
        firstTimestamp: row.timestamp,
        lastTimestamp: row.timestamp
      };
      current.rows += 1;
      current.tokens += row.tokens;
      current.cost += row.cost;
      current.firstTimestamp = Math.min(current.firstTimestamp, row.timestamp);
      current.lastTimestamp = Math.max(current.lastTimestamp, row.timestamp);
      groups.set(row.model, current);

      includedRows += 1;
      tokens += row.tokens;
      cost += row.cost;
    }

    return {
      rows: includedRows,
      tokens,
      cost,
      groups: Array.from(groups.values()).sort((a, b) => b.cost - a.cost || b.tokens - a.tokens)
    };
  }

  function mergeRows(existingRows, nextRows) {
    const map = new Map();
    for (const row of existingRows || []) {
      map.set(row.key, row);
    }
    for (const row of nextRows || []) {
      map.set(row.key, row);
    }
    return Array.from(map.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  function formatTokens(value) {
    if (value >= 1000000) {
      return `${(value / 1000000).toLocaleString("ru-RU", { maximumFractionDigits: 2 })} млн`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} тыс.`;
    }
    return value.toLocaleString("ru-RU", { maximumFractionDigits: 0 });
  }

  function formatMoney(value) {
    return `$${value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function formatDate(value) {
    if (!value) {
      return "";
    }
    return new Date(value).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  const api = {
    aggregateRows,
    clampDateInputValue,
    collectRowsFromDocument,
    dateInputToRange,
    formatDate,
    formatMoney,
    formatTokens,
    isCompleteDateInput,
    mergeRows,
    normalizeSpaces,
    normalizeDateRangeValues,
    parseCursorDate,
    parseMoney,
    parseNumber,
    parseUsageRow,
    resolveDateRangeControls
  };

  global.CursorUsage = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
