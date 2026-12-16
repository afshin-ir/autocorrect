const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { prefixBiLexicon } = require("../core/data/prefix-bi-lexicon.js");
const { prefixBiRules, prefixBiRule, ambiguousPrefixBiRule } = require("../core/rules/prefix-bi.js");

function run(text, mode = "review", enabled = true, lexicon = prefixBiLexicon) {
  const registry = createRuleRegistry(prefixBiRules);
  return analyzeText(text, {
    registry,
    mode,
    context: lexicon ? { lexicon } : {},
    settings: Object.fromEntries(prefixBiRules.map((rule) => [rule.id, enabled]))
  });
}
function byRule(result, id) {
  return result.diagnostics.filter((item) => item.ruleId === id);
}

test("attributes all بی-prefix rules to the second edition without a legacy URL", () => {
  for (const rule of prefixBiRules) {
    assert.equal(rule.source.title, "دستور خطّ فارسی (ویراست دوم)");
    assert.equal(rule.source.url, undefined);
  }
});

test("corrects spaced forms of documented بی-prefix examples", () => {
  const input = "بی تردید، بی توجه، بی حاصل، بی حساب، بی حوصله و بی جهت";
  const result = run(input);
  assert.equal(byRule(result, prefixBiRule.id).length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "بی‌تردید، بی‌توجه، بی‌حاصل، بی‌حساب، بی‌حوصله و بی‌جهت"
  );
});

test("corrects attached forms of known بی-prefix words", () => {
  const input = "بیتوجه و بیقرار";
  const result = run(input);
  assert.equal(byRule(result, prefixBiRule.id).length, 2);
  assert.equal(applyFixes(input, result.fixes), "بی‌توجه و بی‌قرار");
  assert.equal(byRule(result, prefixBiRule.id)[1].source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(byRule(result, prefixBiRule.id)[1].source.locator, "ص ۴۰، بخش فاصله‌گذاری «بی»");
  assert.equal(byRule(result, prefixBiRule.id)[1].source.url, undefined);
});

test("writes lexicalized exceptions without a half-space", () => {
  const input = "بی جا، بی چاره، بی خود، بی داد، بی دل، بی راه، بی زار، بی عار، بی کار، بی نوا، بی هوش، بی هوده و بی گانه";
  const result = run(input);
  assert.equal(byRule(result, prefixBiRule.id).length, 13);
  assert.equal(
    applyFixes(input, result.fixes),
    "بیجا، بیچاره، بیخود، بیداد، بیدل، بیراه، بیزار، بیعار، بیکار، بینوا، بیهوش، بیهوده و بیگانه"
  );
});

test("removes an incorrect half-space from lexicalized exceptions", () => {
  const input = "بی‌جا، بی‌هوده و بی‌گانه";
  const result = run(input);
  assert.equal(byRule(result, prefixBiRule.id).length, 3);
  assert.equal(applyFixes(input, result.fixes), "بیجا، بیهوده و بیگانه");
});

test("preserves full spacing when بی is a preposition", () => {
  assert.equal(run("بی هیچ").diagnostics.length, 0);
  const input = "بی‌هیچ";
  const result = run(input);
  assert.equal(byRule(result, prefixBiRule.id).length, 1);
  assert.equal(applyFixes(input, result.fixes), "بی هیچ");
});

test("normalizes the documented compound بی‌چون‌وچرا", () => {
  for (const input of ["بی چون و چرا", "بی‌چون و چرا", "بی چون‌وچرا", "بیچون‌وچرا"]) {
    const result = run(input);
    assert.equal(byRule(result, prefixBiRule.id).length, 1, input);
    assert.equal(applyFixes(input, result.fixes), "بی‌چون‌وچرا", input);
  }
  assert.equal(run("بی‌چون‌وچرا").diagnostics.length, 0);
  const review = run("بی چون و چرا");
  assert.equal(review.diagnostics.length, 1);
  assert.equal(byRule(review, ambiguousPrefixBiRule.id).length, 0);
});

test("does not guess the role of an unknown بی phrase", () => {
  const result = run("بی کتاب");
  assert.equal(byRule(result, prefixBiRule.id).length, 0);
  assert.equal(byRule(result, ambiguousPrefixBiRule.id).length, 1);
  assert.equal(result.fixes.length, 0);
  assert.equal(result.diagnostics[0].severity, "suggestion");
});

test("does not guess when no lexicon is supplied", () => {
  const result = run("بی توجه و بی دل", "review", true, null);
  assert.equal(byRule(result, prefixBiRule.id).length, 0);
  assert.equal(byRule(result, ambiguousPrefixBiRule.id).length, 2);
  assert.equal(result.fixes.length, 0);
});

test("ambiguous suggestions are review-only", () => {
  const result = run("بی کتاب", "typing");
  assert.equal(byRule(result, ambiguousPrefixBiRule.id).length, 0);
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(بی توجه)، اما بی هیچ و بی دل!";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "(بی‌توجه)، اما بی هیچ و بیدل!"
  );
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 بی توجه و بی دل";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("does not report already-canonical forms", () => {
  const result = run("بی‌توجه، بیدل، بیهوده، بی‌چون‌وچرا");
  assert.equal(result.diagnostics.length, 0);
});

test("supports both typing and review modes without mutating input", () => {
  const input = "بی توجه";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "بی توجه");
});

test("honors registry settings when disabled", () => {
  assert.equal(run("بی توجه و بی دل", "review", false).diagnostics.length, 0);
});

test("does not match a بی-prefix after a ZWNJ inside another word", () => {
  assert.equal(byRule(run("پیش‌بی تردید"), prefixBiRule.id).length, 0);
  assert.equal(byRule(run("پیش‌بی تردید"), ambiguousPrefixBiRule.id).length, 0);
});
