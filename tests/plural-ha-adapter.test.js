const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { pluralHaLexicon } = require("../core/data/plural-ha-lexicon.js");
const { createLexicon } = require("../core/lexicon.js");
const { pluralHaRules, spacedPluralHaRule, requiredPluralHaRule, recommendedPluralHaRule } = require("../core/rules/plural-ha.js");

function run(text, mode = "review", enabled = true, lexicon = pluralHaLexicon) {
  const registry = createRuleRegistry(pluralHaRules);
  return analyzeText(text, {
    registry, mode, context: lexicon ? { lexicon } : {},
    settings: Object.fromEntries(pluralHaRules.map((rule) => [rule.id, enabled]))
  });
}
function byRule(result, id) { return result.diagnostics.filter((item) => item.ruleId === id); }

test("attributes all plural-ha diagnostics to the second edition without an unverified PDF URL", () => {
  for (const rule of pluralHaRules) {
    assert.equal(rule.source.title, "دستور خطّ فارسی (ویراست دوم)");
    assert.equal(rule.source.locator, "ص ۴۱–۴۲، بخش «ها (نشانهٔ جمع)»");
    assert.equal(rule.source.url, undefined);
  }
});

test("corrects a full space before the plural suffix", () => {
  const input = "کتاب ها و خانه هایمان", result = run(input);
  assert.equal(byRule(result, spacedPluralHaRule.id).length, 2);
  assert.equal(applyFixes(input, result.fixes), "کتاب‌ها و خانه‌هایمان");
});
test("uses a suggestion, not an error or automatic fix, for optional attached forms", () => {
  const input = "کتابها و دفترها", result = run(input);
  const suggestions = byRule(result, recommendedPluralHaRule.id);
  assert.equal(suggestions.length, 1);
  assert.ok(suggestions.every((item) => item.severity === "suggestion"));
  assert.ok(suggestions.every((item) => item.autoFix === null));
  assert.equal(result.fixes.length, 0);
  assert.equal(result.conflicts.length, 0);
});
test("uses lexicon metadata for explicit mandatory examples", () => {
  const input = "خانهها، میوهها، بمبها، پلهها، سفینهها و فقیهها", result = run(input);
  const required = byRule(result, requiredPluralHaRule.id);
  assert.equal(required.length, 6);
  assert.ok(required.every((item) => item.severity === "error"));
  assert.equal(applyFixes(input, result.fixes), "خانه‌ها، میوه‌ها، بمب‌ها، پله‌ها، سفینه‌ها و فقیه‌ها");
});
test("lexicon classifies explicit examples by documented reason", () => {
  assert.equal(pluralHaLexicon.hasFeature("آنزیم", "pluralHaRequired", true), true);
  assert.equal(pluralHaLexicon.hasFeature("آنزیم", "pluralHaReason", "foreign-example"), true);
  assert.equal(pluralHaLexicon.hasFeature("پیش‌بینی", "pluralHaReason", "toothy-example"), true);
  assert.equal(pluralHaLexicon.hasFeature("سعدی", "pluralHaReason", "proper-name-example"), true);
  assert.equal(pluralHaLexicon.hasFeature("خانه", "finalHe", "silent"), true);
  assert.equal(pluralHaLexicon.hasFeature("فقیه", "finalHe", "pronounced"), true);
  assert.equal(pluralHaLexicon.hasFeature("خط‌مشی", "pluralHaReason", "final-ya"), true);
});
test("does not guess lexicon-dependent mandatory cases when no lexicon is supplied", () => {
  const result = run("آنزیمها، خانهها، کتابها", "review", true, null);
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 0);
  assert.equal(byRule(result, recommendedPluralHaRule.id).length, 3);
});
test("supports an injected lexicon without depending on the bundled seed", () => {
  const custom = createLexicon({
    sources: [{ id: "test", title: "Test lexicon", license: "Original test data" }],
    entries: [{ form: "واژه", sourceId: "test", features: { pluralHaRequired: true, pluralHaReason: "explicit-example" } }]
  });
  const result = run("واژهها", "review", true, custom);
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 1);
  assert.equal(applyFixes("واژهها", result.fixes), "واژه‌ها");
});
test("requires separation after final y but only recommends it after ط and ظ", () => {
  const input = "نیها، خط‌مشیها، استنباطها و تلفظها", result = run(input);
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 2);
  assert.equal(byRule(result, recommendedPluralHaRule.id).length, 2);
  assert.ok(byRule(result, recommendedPluralHaRule.id).every((item) => item.autoFix === null));
  assert.equal(applyFixes(input, result.fixes), "نی‌ها، خط‌مشی‌ها، استنباطها و تلفظها");
});
test("recognizes the exact foreign-word examples on printed page 41", () => {
  const result = run("آنزیمها، پوزیسیونها، فرمالیستها، مارکسیستها و ویتامینها");
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 5);
});

test("recognizes the exact pronounced-final-he examples on printed page 41", () => {
  const result = run("بمبها، پلهها، سفینهها و فقیهها");
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 4);
});

test("recognizes the explicit toothy and proper-name examples", () => {
  const result = run("پیش‌بینیها، حساسیتها، دانستنیها، نشستها، سعدیها، فردوسیها، مولویها و هدایتها");
  assert.equal(byRule(result, requiredPluralHaRule.id).length, 8);
});
test("does not mistake listed non-plural words for the plural suffix", () => {
  for (const word of ["تنها", "تنهایی", "رها", "بها", "آها", "مها", "سها", "فقها", "سفها", "انتها", "اشتها", "منتها", "منها", "منهای", "گرانبها", "خونبها", "کمبها", "پربها"]) {
    const result = run(word);
    assert.equal(byRule(result, requiredPluralHaRule.id).length, 0, word);
    assert.equal(byRule(result, recommendedPluralHaRule.id).length, 0, word);
  }
});
test("does not report already separated forms", () => {
  assert.equal(run("کتاب‌ها، خانه‌ها، نی‌ها، داناها").diagnostics.length, 0);
});
test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(کتاب ها)، خانهها؛ و کتابها!", result = run(input);
  assert.equal(applyFixes(input, result.fixes), "(کتاب‌ها)، خانه‌ها؛ و کتابها!");
  assert.equal(byRule(result, recommendedPluralHaRule.id).length, 1);
});
test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانهها و کتابها", result = run(input);
  for (const item of result.diagnostics) assert.equal(input.slice(item.start, item.end), item.text);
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
