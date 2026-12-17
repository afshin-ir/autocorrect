"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const {
  compoundSuffixesRule
} = require("../core/rules/compound-suffixes.js");

function run(text, mode = "review") {
  return analyzeText(text, {
    registry: createRuleRegistry([compoundSuffixesRule]),
    mode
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

test("leaves explicitly review-only book examples to their existing rules", () => {
  assert.equal(run("اخلال کننده").diagnostics.length, 0);
  assert.equal(run("یاری دهنده").diagnostics.length, 0);
});

test("does not infer a compound from an unknown stem", () => {
  assert.equal(run("بلاتشخیص کننده").diagnostics.length, 0);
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
