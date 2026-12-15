const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const {
  pluralHaRules,
  spacedPluralHaRule,
  requiredPluralHaRule,
  recommendedPluralHaRule
} = require("../core/rules/plural-ha.js");

function run(text, mode = "review", enabled = true) {
  const registry = createRuleRegistry(pluralHaRules);
  return analyzeText(text, {
    registry,
    mode,
    settings: Object.fromEntries(pluralHaRules.map((rule) => [rule.id, enabled]))
  });
}

function byRule(result, id) {
  return result.diagnostics.filter((item) => item.ruleId === id);
}

test("corrects a full space before the plural suffix", () => {
  const input = "کتاب ها و خانه هایمان";
  const result = run(input);
  assert.equal(byRule(result, spacedPluralHaRule.id).length, 2);
  assert.equal(applyFixes(input, result.fixes), "کتاب‌ها و خانه‌هایمان");
});

test("uses a suggestion, not an error or automatic fix, for optional attached forms", () => {
  const input = "کتابها و دفترها";
  const result = run(input);
  const suggestions = byRule(result, recommendedPluralHaRule.id);
  assert.equal(suggestions.length, 1);
  assert.ok(suggestions.every((item) => item.severity === "suggestion"));
  assert.ok(suggestions.every((item) => item.autoFix === null));
  assert.equal(result.fixes.length, 0);
  assert.equal(result.conflicts.length, 0);
});

test("treats the explicit mandatory examples as safe corrections", () => {
  const input = "خانهها، میوهها، بمبها، پلهها، سفینهها و فقیهها";
  const result = run(input);
  const required = byRule(result, requiredPluralHaRule.id);
  assert.equal(required.length, 6);
  assert.ok(required.every((item) => item.severity === "error"));
  assert.equal(
    applyFixes(input, result.fixes),
    "خانه‌ها، میوه‌ها، بمب‌ها، پله‌ها، سفینه‌ها و فقیه‌ها"
  );
});

test("requires separation after final y, ط and ظ", () => {
  const input = "نیها، خط‌مشیها، استنباطها و تلفظها";
  const result = run(input);
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 4);
  assert.equal(
    applyFixes(input, result.fixes),
    "نی‌ها، خط‌مشی‌ها، استنباط‌ها و تلفظ‌ها"
  );
});

test("recognizes additional explicit examples from the standard", () => {
  const input = "آنزیمها، حساسیتها، دانستنیها، نشستها و فردوسیها";
  const result = run(input);
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 5);
});

test("does not mistake listed non-plural words for the plural suffix", () => {
  for (const word of [
    "تنها", "تنهایی", "رها", "بها", "آها", "مها", "سها",
    "فقها", "سفها", "انتها", "اشتها", "منتها", "منها", "منهای",
    "گرانبها", "خونبها", "کمبها", "پربها"
  ]) {
    const result = run(word);
    assert.equal(byRule(result, requiredPluralHaRule.id).length, 0, word);
    assert.equal(byRule(result, recommendedPluralHaRule.id).length, 0, word);
  }
});

test("does not report already separated forms", () => {
  const result = run("کتاب‌ها، خانه‌ها، نی‌ها، داناها");
  assert.equal(result.diagnostics.length, 0);
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(کتاب ها)، خانهها؛ و کتابها!";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "(کتاب‌ها)، خانه‌ها؛ و کتاب‌ها!"
  );
  assert.equal(byRule(result, recommendedPluralHaRule.id).length, 1);
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانهها و کتابها";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports both typing and review modes without mutating input", () => {
  const input = "کتاب ها و خانهها";
  assert.equal(run(input, "typing").diagnostics.length, 2);
  assert.equal(run(input, "review").diagnostics.length, 2);
  assert.equal(input, "کتاب ها و خانهها");
});

test("honors the registry settings when disabled", () => {
  assert.equal(run("کتاب ها و کتابها", "review", false).diagnostics.length, 0);
});

test("separates the three policy classes in registry metadata", () => {
  assert.equal(spacedPluralHaRule.autoFixPolicy, "safe-only");
  assert.equal(requiredPluralHaRule.autoFixPolicy, "safe-only");
  assert.equal(recommendedPluralHaRule.autoFixPolicy, "never");
});
