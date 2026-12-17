"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const {
  compoundSuffixesRule,
  DEFAULT_SUFFIXES,
  normalizeSuffixes
} = require("../core/rules/compound-suffixes.js");

function run(text, mode = "review", compoundSuffixes = DEFAULT_SUFFIXES) {
  return analyzeText(text, {
    registry: createRuleRegistry([compoundSuffixesRule]),
    mode,
    context: { compoundSuffixes }
  });
}

function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === compoundSuffixesRule.id);
}

test("uses a half-space after a joining final letter", () => {
  const input = "مهمان کننده";
  const result = run(input);
  assert.equal(byRule(result).length, 1);
  assert.equal(applyFixes(input, result.fixes), "مهمان‌کننده");
});

test("joins directly after a non-joining final letter", () => {
  const input = "دلسرد کننده";
  const result = run(input);
  assert.equal(byRule(result).length, 1);
  assert.equal(applyFixes(input, result.fixes), "دلسردکننده");
});

test("repairs joined and half-spaced forms to the same canonical spelling", () => {
  assert.equal(applyFixes("مهمانکننده", run("مهمانکننده").fixes), "مهمان‌کننده");
  assert.equal(applyFixes("دلسرد‌کننده", run("دلسرد‌کننده").fixes), "دلسردکننده");
});

test("preserves already canonical forms", () => {
  assert.equal(run("مهمان‌کننده و دلسردکننده").diagnostics.length, 0);
});

test("applies the configured suffix rule to previously exceptional stems", () => {
  assert.equal(applyFixes("اخلال کننده", run("اخلال کننده").fixes), "اخلال‌کننده");
  assert.equal(applyFixes("یاری دهنده", run("یاری دهنده").fixes), "یاری‌دهنده");
});

test("applies the rule to stems absent from the lexicon", () => {
  assert.equal(applyFixes("بلاتشخیص کننده", run("بلاتشخیص کننده").fixes), "بلاتشخیص‌کننده");
});

test("uses suffixes supplied by settings, including user-added suffixes", () => {
  const input = "ابررسانا ساز";
  const result = run(input, "review", ["ساز"]);
  assert.equal(applyFixes(input, result.fixes), "ابررساناساز");
  assert.equal(run(input, "review", []).diagnostics.length, 0);
});

test("supports both typing and review modes", () => {
  for (const mode of ["typing", "review"]) {
    const input = "مهمان کننده، دلسرد کننده";
    const result = run(input, mode);
    assert.equal(byRule(result).length, 2, mode);
    assert.equal(applyFixes(input, result.fixes), "مهمان‌کننده، دلسردکننده", mode);
  }
});

test("preserves punctuation and UTF-16 offsets", () => {
  const input = "😀 (مهمان کننده)، دلسرد کننده!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "😀 (مهمان‌کننده)، دلسردکننده!");
  for (const item of byRule(result)) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("normalizes, validates, and deduplicates configured suffixes", () => {
  assert.deepEqual(normalizeSuffixes([" ساز ", "ساز", "پسوند-نامعتبر", "دو واژه", ""]), ["ساز"]);
  assert.deepEqual(normalizeSuffixes([]), []);
});


test("supports a stem that already contains an internal half-space", () => {
  const input = "دست‌نویس کننده";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "دست‌نویس‌کننده");
});

test("does not split lexicalized words ending in ها even if ها is configured as a suffix", () => {\n  for (const word of ["منتها", "منها", "منهای", "انتها", "اشتها", "تنها", "بها"]) {\n    const result = run(word, "review", ["ها"]);\n    assert.equal(result.diagnostics.length, 0, word);\n    assert.equal(result.fixes.length, 0, word);\n  }\n});\n\ntest("supports a custom suffix after a non-joining final letter", () => {
  const input = "دریا ساز";
  const result = run(input, "review", ["ساز"]);
  assert.equal(applyFixes(input, result.fixes), "دریاساز");
});
