const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { finalHeLexicon } = require("../core/data/final-he-lexicon.js");
const { suffixGiyRule } = require("../core/rules/suffix-giy.js");

function run(text, lexicon = finalHeLexicon) {
  return analyzeText(text, {
    registry: createRuleRegistry([suffixGiyRule]),
    mode: "review",
    context: lexicon ? { lexicon } : {}
  });
}

test("corrects all explicitly documented suffix-giy forms", () => {
  const input = "بی علاقه گی، جمله گی، خانه گی، ویژه گی، هفته گی، همه گی و همیشه گی";
  const result = run(input);
  assert.equal(result.diagnostics.length, 7);
  assert.equal(
    applyFixes(input, result.fixes),
    "بی‌علاقگی، جملگی، خانگی، ویژگی، هفتگی، همگی و همیشگی"
  );
});

test("corrects repeated occurrences and preserves punctuation", () => {
  const input = "(خانه گی)، اما خانه گی!";
  assert.equal(
    applyFixes(input, run(input).fixes),
    "(خانگی)، اما خانگی!"
  );
});

test("does not match longer unrelated words or unknown variants", () => {
  assert.equal(run("خانه گیتی و جمله گیتی").diagnostics.length, 0);
  assert.equal(run("خانه گیاهی").diagnostics.length, 0);
});

test("does not guess when no lexicon is supplied", () => {
  assert.equal(run("خانه گی", null).diagnostics.length, 0);
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانه گی";
  const result = run(input);
  assert.equal(input.slice(result.diagnostics[0].start, result.diagnostics[0].end), "خانه گی");
});

test("uses the official Academy source and safe-only policy", () => {
  const result = run("ویژه گی");
  assert.equal(result.diagnostics[0].source.locator, "ص ۴۶، یادداشت پایانی بخش «یای نکره و مصدری و نسبت»");
  assert.equal(result.diagnostics[0].autoFix.policy, "safe-only");
});
