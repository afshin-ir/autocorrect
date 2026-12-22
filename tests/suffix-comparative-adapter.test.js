const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { comparativeLexicon } = require("../core/data/comparative-lexicon.js");
const {
  suffixComparativeRules,
  suffixComparativeRule,
  ambiguousComparativeRule
} = require("../core/rules/suffix-comparative.js");

function run(text, mode = "review", enabled = true, lexicon = comparativeLexicon) {
  const registry = createRuleRegistry(suffixComparativeRules);
  return analyzeText(text, {
    registry,
    mode,
    context: lexicon ? { lexicon } : {},
    settings: Object.fromEntries(suffixComparativeRules.map((rule) => [rule.id, enabled]))
  });
}
function byRule(result, id) {
  return result.diagnostics.filter((item) => item.ruleId === id);
}

test("corrects full spaces before comparative and superlative suffixes", () => {
  const input = "بزرگ تر، بزرگ ترین، زیبا ترین";
  const result = run(input);
  assert.equal(byRule(result, suffixComparativeRule.id).length, 3);
  assert.equal(applyFixes(input, result.fixes), "بزرگ‌تر، بزرگ‌ترین، زیباترین");
});

test("removes incorrect half-spaces after non-joining final letters", () => {
  const input = "زیبا‌تر و زیبا‌ترین";
  const result = run(input);
  assert.equal(byRule(result, suffixComparativeRule.id).length, 2);
  assert.equal(applyFixes(input, result.fixes), "زیباتر و زیباترین");
});

test("preserves correct half-spaced comparative forms", () => {
  const input = "بزرگ‌تر و بزرگ‌ترین";
  assert.equal(run(input).diagnostics.length, 0);
});

test("uses only the comparative exceptions explicitly listed in the second-edition rule", () => {
  const input = "به تر، بیش تر و کم تر";
  const result = run(input);
  assert.equal(byRule(result, suffixComparativeRule.id).length, 3);
  assert.equal(applyFixes(input, result.fixes), "بهتر، بیشتر و کمتر");
  assert.ok(byRule(result, suffixComparativeRule.id).every((item) =>
    item.source.title === "دستور خطّ فارسی (ویراست دوم)"
  ));
});

test("applies the general half-space rule to spaced superlative forms", () => {
  const input = "به ترین، بیش ترین و کم ترین";
  const result = run(input);
  assert.equal(byRule(result, suffixComparativeRule.id).length, 3);
  assert.equal(applyFixes(input, result.fixes), "به‌ترین، بیش‌ترین و کم‌ترین");
});

test("recognizes unvowelled مهتر and کهتر as current Academy exceptions", () => {
  const input = "مِه تر، کِه ترین؛ مه تر و که ترین";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "مِه‌تر، کِه‌ترین؛ مهتر و که‌ترین"
  );
  const unvowelled = byRule(result, suffixComparativeRule.id).filter((item) =>
    item.text.startsWith("مه") || item.text.startsWith("که")
  );
  assert.ok(unvowelled.every((item) =>
    item.source.title === "دستور خطّ فارسی (ویراست دوم)"
  ));
});

test("does not automatically resolve the ambiguous stem کلان", () => {
  const result = run("کلان تر");
  assert.equal(byRule(result, suffixComparativeRule.id).length, 0);
  assert.equal(byRule(result, ambiguousComparativeRule.id).length, 1);
  assert.equal(result.fixes.length, 0);
  assert.equal(result.diagnostics[0].severity, "suggestion");
  assert.equal(result.diagnostics[0].autoFix, null);
  assert.equal(result.diagnostics[0].replacements[0], "کلان‌تر");
});

test("keeps the lexicalized noun کلانتر and accepts explicit کلان‌ترین", () => {
  assert.equal(run("کلانتر").diagnostics.length, 0);
  assert.equal(applyFixes("کلان ترین", run("کلان ترین").fixes), "کلان‌ترین");
});

test("corrects attached superlatives while preserving lexicalized forms", () => {
  const input = "بزرگترین، زیباترین، کلانترین، بهترین، بیشترین، کمترین، مِهترین، کِهترین، مهترین، کهترین و نسترین";
  const result = run(input);
  assert.equal(byRule(result, suffixComparativeRule.id).length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "بزرگ‌ترین، زیباترین، کلان‌ترین، بهترین، بیشترین، کمترین، مِه‌ترین، کِه‌ترین، مه‌ترین، که‌ترین و نسترین"
  );
});

test("never inserts a half-space into بهترین، کمترین or بیشترین", () => {
  const input = "بهترین، کمترین و بیشترین";
  for (const mode of ["typing", "review"]) {
    const result = run(input, mode);
    assert.equal(byRule(result, suffixComparativeRule.id).length, 0);
    assert.equal(result.diagnostics.length, 0);
    assert.equal(result.fixes.length, 0);
    assert.equal(applyFixes(input, result.fixes), input);
  }
});

test("does not split attached comparative words such as دفتر, بهتر or کمتر", () => {
  const input = "دفتر، بهتر، بیشتر، کمتر و کلانتر";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not treat نسترین as a superlative suffix", () => {
  assert.equal(run("نسترین").diagnostics.length, 0);
});

test("does not guess when no lexicon is supplied", () => {
  const result = run("به تر، بزرگ تر، کلان تر", "review", true, null);
  assert.equal(result.diagnostics.length, 0);
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(بزرگ تر)، اما بهتر و زیبا ترین!";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "(بزرگ‌تر)، اما بهتر و زیباترین!"
  );
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 بزرگ تر و زیبا ترین";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes without mutating input", () => {
  const input = "بزرگ تر";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "بزرگ تر");
});

test("honors registry settings when disabled", () => {
  assert.equal(run("بزرگ تر و بزرگترین", "review", false).diagnostics.length, 0);
});

test("separates the automatic and ambiguous policies", () => {
  assert.equal(suffixComparativeRule.autoFixPolicy, "safe-only");
  assert.equal(ambiguousComparativeRule.autoFixPolicy, "never");
});
