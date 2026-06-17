const assert = require("node:assert/strict");
const fs = require("node:fs");
const Usage = require("../src/shared.js");

const html = fs.readFileSync("page.html", "utf8");

function stripTags(value) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function attr(value, name) {
  const match = value.match(new RegExp(`${name}="([^"]*)"`));
  return match ? match[1].replace(/&nbsp;/g, " ") : "";
}

function makeCell(cellHtml) {
  return {
    textContent: stripTags(cellHtml),
    getAttribute(name) {
      return attr(cellHtml, name);
    },
    querySelector(selector) {
      if (selector === "[title]" || selector.includes("[title")) {
        const match = cellHtml.match(/<[^>]+title="[^"]*"[^>]*>/);
        if (!match) {
          return null;
        }
        return {
          textContent: stripTags(cellHtml),
          getAttribute(name) {
            return attr(match[0], name);
          }
        };
      }
      return null;
    }
  };
}

function makeRow(rowHtml) {
  return {
    querySelectorAll(selector) {
      assert.equal(selector, '[role="cell"]');
      return rowHtml
        .split('<div role="cell"')
        .slice(1)
        .map((part) => makeCell(`<div role="cell"${part}`));
    }
  };
}

const rowHtml = html.split('<div role="row" class="dashboard-table-row"').slice(1, 11);
assert.equal(rowHtml.length, 10);

const rows = rowHtml.map((row) => Usage.parseUsageRow(makeRow(`<div role="row"${row}`), 2026)).filter(Boolean);
assert.equal(rows.length, 10);
assert.equal(rows[0].model, "composer-2.5");
assert.ok(rows[0].tokens > 0);
assert.ok(rows[0].cost >= 0);

const aggregate = Usage.aggregateRows(rows);
assert.equal(aggregate.groups[0].model, "composer-2.5");
assert.ok(aggregate.tokens > 1000000);
assert.ok(aggregate.cost > 0);

console.log(`Fixture test passed: ${rows.length} rows, ${Usage.formatTokens(aggregate.tokens)}, ${Usage.formatMoney(aggregate.cost)}`);
