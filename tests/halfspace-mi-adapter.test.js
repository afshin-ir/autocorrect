const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { miHalfSpaceRule } = require("../core/rules/halfspace-mi.js");

function run(text, mode = "review") {
  const registry = createRuleRegistry([miHalfSpaceRule]);
  return analyzeText(text, { registry, mode });
}

test("reports the existing می rule with an exact UTF-16 range", () => {
  const input = "امروز می شود بهتر نوشت.";
  const result = run(input);
  assert.equal(result.diagnostics.length, 1);
  const item = result.diagnostics[0];
  assert.equal(input.slice(item.start, item.end), "می شود");
  assert.equal(item.text, "می شود");
  assert.deepEqual(item.replacements, ["می‌شود"]);
  assert.equal(item.autoFix.policy, "safe-only");
  assert.equal(item.ruleId, "fa.halfspace.mi");
  assert.equal(applyFixes(input, result.fixes), "امروز می‌شود بهتر نوشت.");
});

test("recognizes نمی with the same half-space behavior", () => {
  const result = run("او نمی رود.");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].text, "نمی رود");
  assert.equal(result.fixes[0].replacement, "نمی‌رود");
});

test("finds multiple occurrences in a full review text", () => {
  const input = "می شود و نمی رود؛ سپس می نویسد.";
  const result = run(input);
  assert.deepEqual(
    result.diagnostics.map((item) => item.text),
    ["می شود", "نمی رود", "می نویسد"]
  );
  assert.equal(
    applyFixes(input, result.fixes),
    "می‌شود و نمی‌رود؛ سپس می‌نویسد."
  );
});

test("does not report already-canonical half-spaced forms", () => {
  const result = run("می‌شود و نمی‌رود.");
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves punctuation and surrounding text outside the diagnostic range", () => {
  const input = "(می شود)، اما نمی رود!";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["می شود", "نمی رود"]);
  assert.equal(applyFixes(input, result.fixes), "(می‌شود)، اما نمی‌رود!");
});

test("matches the legacy boundary rule, including ZWNJ as a boundary", () => {
  const zwnjInput = "کلمه‌می شود";
  const zwnjResult = run(zwnjInput);
  assert.equal(zwnjResult.diagnostics.length, 1);
  assert.equal(zwnjResult.diagnostics[0].text, "می شود");
  assert.equal(applyFixes(zwnjInput, zwnjResult.fixes), "کلمه‌می‌شود");

  for (const input of ["کلمهمی شود", "کلمه_می شود", "می\u00a0شود", "می\nشود"]) {
    assert.equal(run(input).diagnostics.length, 0, input);
  }
});

test("uses UTF-16 offsets correctly after supplementary characters", () => {
  const input = "😀 می شود";
  const result = run(input);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(input.slice(result.diagnostics[0].start, result.diagnostics[0].end), "می شود");
});

test("is available in both typing and review modes without changing text", () => {
  const input = "می شود";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "می شود");
});

test("honors the registry setting when the rule is disabled", () => {
  const registry = createRuleRegistry([miHalfSpaceRule]);
  const result = analyzeText("می شود", {
    registry,
    mode: "review",
    settings: { "fa.halfspace.mi": false }
  });
  assert.equal(result.diagnostics.length, 0);
});

test("returns only diagnostics and fix plans; it never mutates the input", () => {
  const input = "می شود";
  const result = run(input);
  assert.equal(input, "می شود");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.fixes.length, 1);
});
