"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { doubleWawRule, analyzeDoubleWaw, DOUBLE_WAW_ENTRIES } = require("../core/rules/double-waw.js");
const { experimentalRules, analyzeExperimentalRule } = require("../core/experimental-engine.js");

function run(text, mode = "review") {
  return analyzeText(text, {
    registry: createRuleRegistry([doubleWawRule]),
    mode
  });
}

function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === doubleWawRule.id);
}

test("suggests the exact two-waw spellings listed on printed page 60", () => {
  const input = "طاوس، کیکاوس، لهاور";
  const reports = byRule(run(input));
  assert.equal(reports.length, 3);
  assert.deepEqual(reports.map((item) => item.replacements[0]), [
    "طاووس", "کیکاووس", "لهاوور"
  ]);
  assert.ok(reports.every((item) => item.severity === "suggestion" && item.autoFix === null));
});

test("never auto-fixes the double-waw examples", () => {
  const input = "طاوس، کیکاوس، لهاور";
  const result = run(input);
  assert.equal(result.fixes.length, 0);
  assert.equal(run(input, "typing").diagnostics.length, 0);
});

test("preserves the registered proper-name variants and already-correct examples", () => {
  const input = "داوود، داود، داوودی، داودی، کاووس، کاوس، کاووسی، کاوسی، طاووس، کیکاووس، لَهاوور، هَوو، لاهور";
  assert.equal(byRule(run(input)).length, 0);
});

test("registers the page-60 rule for review only", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === doubleWawRule.id));
  const result = analyzeExperimentalRule("طاوس", doubleWawRule.id, { mode: "review" });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.fixes.length, 0);
});

test("attributes every suggestion to the exact second-edition page", () => {
  const report = byRule(run("طاوس"))[0];
  assert.equal(report.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(report.source.locator, "ص ۵۹، واژه‌های دارای هجای میانی و پایانی «ـووـ»");
  assert.equal(report.source.url, undefined);
  assert.equal(DOUBLE_WAW_ENTRIES.length, 3);
});

test("preserves punctuation and UTF-16 offsets", () => {
  const input = "😀 (طاوس)، اما کیکاوس!";
  for (const item of byRule(run(input))) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});
