const assert = require("node:assert/strict");
const Usage = require("../src/shared.js");

const minValue = "2026-05-19";
const maxValue = "2026-06-17";

const typingYear = Usage.resolveDateRangeControls({
  startValue: "0002-05-19",
  endValue: maxValue,
  minValue,
  maxValue,
  clamp: false
});

assert.deepEqual(typingYear, {
  start: "0002-05-19",
  end: maxValue
});

const committedTooEarly = Usage.resolveDateRangeControls({
  startValue: "0002-05-19",
  endValue: maxValue,
  minValue,
  maxValue,
  clamp: true
});

assert.deepEqual(committedTooEarly, {
  start: minValue,
  end: maxValue
});

const committedAllowedDate = Usage.resolveDateRangeControls({
  startValue: "2026-05-19",
  endValue: maxValue,
  minValue,
  maxValue,
  clamp: true
});

assert.deepEqual(committedAllowedDate, {
  start: "2026-05-19",
  end: maxValue
});

const incompleteDate = Usage.resolveDateRangeControls({
  startValue: "2026-05",
  endValue: maxValue,
  minValue,
  maxValue,
  clamp: true
});

assert.deepEqual(incompleteDate, {
  start: "2026-05",
  end: maxValue
});

const reversedRange = Usage.resolveDateRangeControls({
  startValue: "2026-06-15",
  endValue: "2026-05-20",
  minValue,
  maxValue,
  clamp: true
});

assert.deepEqual(reversedRange, {
  start: "2026-05-20",
  end: "2026-05-20"
});

console.log("Date control test passed");
