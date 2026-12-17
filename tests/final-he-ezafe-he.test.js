"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { experimentalLexicon } = require("../core/data/experimental-lexicon.js");
const { finalHeRule } = require("../core/rules/final-he.js");
const { ezafeHeRule } = require("../core/rules/ezafe-he.js");

function run(rule, input, lexicon = experimentalLexicon, mode = "review") {
  return analyzeText(input, {
    registry: createRuleRegistry([rule]),
    mode,
    context: { lexicon }
  });
}

test("final-he joins suffixes after the Academy examples of pronounced final heh", () => {
  const input = "گره‌ای و متوجه‌اش و بازده‌ام";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "گرهی و متوجهش و بازدهم");
  assert.equal(result.diagnostics.length, 3);
});

test("final-he also attaches separated suffixes after pronounced final heh", () => {
  const input = "توجه اش و بازده ام";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "توجهش و بازدهم");
  assert.equal(result.diagnostics.length, 2);
});

test("final-he leaves silent and ambiguous heh forms and spelled-out names untouched", () => {
  const input = "خانه‌ای و روزه‌ای و کلبه‌ای و دانشگاه‌ای. اند ام";
  const result = run(finalHeRule, input);
  assert.equal(result.diagnostics.length, 0);
});

test("final-he corrects the explicit ezafe mark after pronounced heh to kasra", () => {
  const input = "بازدۀ تولید و بزۀ بزرگ و فرماندۀ سپاه و گرۀ کور و متوجۀ موضوع";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "بازدهِ تولید و بزهِ بزرگ و فرماندهِ سپاه و گرهِ کور و متوجهِ موضوع");
  assert.equal(result.diagnostics.length, 5);
});

test("final-he does not infer plural-g forms without an explicit Academy rule", () => {
  assert.equal(run(finalHeRule, "کننده‌گان و گرفته‌گان و ژرفه‌گان").diagnostics.length, 0);
});

test("ezafe-he accepts هٔ as canonical and corrects independent ۀ to هٔ", () => {
  const input = "نسخهٔ من و ایدۀ تازه و نسخۀ دوم و خانهء او";
  const result = run(ezafeHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "نسخهٔ من و ایدهٔ تازه و نسخهٔ دوم و خانهٔ او");
  assert.equal(result.diagnostics.length, 3);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["ایدۀ", "نسخۀ", "خانهء"]);
});

test("ezafe-he converts the spaced yeh forms to the canonical ezafe mark", () => {
  const input = "خانه ی من و خانه‌یِ او";
  const result = run(ezafeHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "خانهٔ من و خانهٔ او");
  assert.equal(result.diagnostics.length, 2);
});

test("ezafe-he does not rewrite pronounced, ambiguous or unknown final heh", () => {
  const input = "فرماندهٔ سپاه و روزهٔ من و ژرفهٔ او";
  assert.equal(run(ezafeHeRule, input).diagnostics.length, 0);
});

test("ezafe-he does not infer a missing ezafe without an explicit marker", () => {
  const input = "خانه من و برنامه روزانه";
  assert.equal(run(ezafeHeRule, input).diagnostics.length, 0);
});

test("both rules preserve UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانهٔ من؛ فرماندهٔ سپاه؛ گره‌ای";
  for (const rule of [finalHeRule, ezafeHeRule]) {
    const result = run(rule, input);
    for (const item of result.diagnostics) {
      assert.equal(input.slice(item.start, item.end), item.text);
    }
  }
});

test("Tihu-derived evidence remains attributed to the pronunciation source", () => {
  const result = run(finalHeRule, "توجیه‌ای");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(
    result.diagnostics[0].source.pronunciationSource.license,
    "GPL-3.0-or-later"
  );
});