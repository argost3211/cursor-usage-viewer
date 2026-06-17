const assert = require("node:assert/strict");
const Usage = require("../src/shared.js");

assert.equal(Usage.parseNumber("452,1 тыс."), 452100);
assert.equal(Usage.parseNumber("163 тыс."), 163000);
assert.equal(Usage.parseMoney("0,25 $"), 0.25);

const timestamp = Usage.parseCursorDate("Jun 4, 2026, 03:41:23 PM GMT+4");
assert.equal(new Date(timestamp).toISOString(), "2026-06-04T11:41:23.000Z");

const aggregate = Usage.aggregateRows([
  { timestamp, model: "composer-2.5", tokens: 452100, cost: 0.25 },
  { timestamp: timestamp + 1000, model: "composer-2.5", tokens: 97800, cost: 0.05 },
  { timestamp, model: "claude-4-sonnet", tokens: 1000, cost: 0.01 }
]);

assert.equal(aggregate.rows, 3);
assert.equal(aggregate.groups[0].model, "composer-2.5");
assert.equal(aggregate.groups[0].tokens, 549900);
assert.equal(aggregate.groups[0].cost, 0.3);

console.log("Smoke test passed");
