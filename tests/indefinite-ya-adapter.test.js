const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { finalHeLexicon } = require("../core/data/final-he-lexicon.js");
const { indefiniteYaRules, indefiniteYaRule, ambiguousIndefiniteYaRule } = require("../core/rules/indefinite-ya.js");

function run(text, mode = "review", lexicon = finalHeLexicon) {
  return analyzeText(text, {
    registry: createRuleRegistry(indefiniteYaRules),
    mode,
    context: lexicon ? { lexicon } : {}
  });
}
function byRule(result, id) {
  return result.diagnostics.filter((item) => item.ruleId === id);
}

test("uses Academy's silent-he example for indefinite ya", () => {
  const input = "خانه ای";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "خانه‌ای");
  assert.equal(byRule(result, indefiniteYaRule.id).length, 1);
});

test("uses Academy's pronounced-he example for indefinite ya", () => {
  const input = "گره ای";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "گرهی");
  assert.equal(byRule(result, indefiniteYaRule.id).length, 1);
});

test("uses pronunciation data for pronounced final he beyond the legacy examples", () => {
  const input = "توجیه ای، گروه ای، فرمانده ای";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "توجیهی، گروهی، فرماندهی"
  );
  assert.equal(byRule(result, indefiniteYaRule.id).length, 3);
});

test("offers review-only alternatives when pronunciations disagree", () => {
  const input = "روزه ای و نه ای";
  const result = run(input);
  const suggestions = byRule(result, ambiguousIndefiniteYaRule.id);
  assert.equal(suggestions.length, 2);
  assert.equal(result.fixes.length, 0);
  assert.deepEqual(suggestions.map((item) => item.replacements), [
    ["روزه‌ای", "روزهی"],
    ["نه‌ای", "نهی"]
  ]);
  assert.ok(suggestions.every((item) => item.autoFix === null && item.severity === "suggestion"));
});

test("does not guess at words absent from the pronunciation lexicon", () => {
  assert.equal(finalHeLexicon.has("ژرفه"), false);
  assert.equal(run("ژرفه ای").diagnostics.length, 0);
});

test("supports multiple occurrences and preserves punctuation", () => {
  const input = "(خانه ای)، سپس گره ای!";
  assert.equal(
    applyFixes(input, run(input).fixes),
    "(خانه‌ای)، سپس گرهی!"
  );
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانه ای و گره ای";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("ambiguous pronunciation is not suggested in typing mode", () => {
  const result = run("روزه ای", "typing");
  assert.equal(result.diagnostics.length, 0);
});

test("the Tihu subset is classified conservatively and reproducibly", () => {
  const entries = finalHeLexicon.list().filter((entry) =>
    entry.sourceId === "tihu-persian-pronunciation-dictionary" &&
    Object.prototype.hasOwnProperty.call(entry.features, "finalHe")
  );
  assert.equal(entries.length, 290);
  assert.equal(entries.filter((entry) => entry.features.finalHe === "pronounced").length, 35);
  assert.equal(entries.filter((entry) => entry.features.finalHe === "silent").length, 253);
  assert.equal(entries.filter((entry) => entry.features.finalHe === "ambiguous").length, 2);
});

test("keeps safe and ambiguous policies separate", () => {
  assert.equal(indefiniteYaRule.autoFixPolicy, "safe-only");
  assert.equal(ambiguousIndefiniteYaRule.autoFixPolicy, "never");
});
