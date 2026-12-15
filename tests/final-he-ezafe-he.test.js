"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createLexicon } = require("../core/lexicon.js");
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

test("final-he joins suffixes after pronounced final heh", () => {
  const input = "گره‌ای و مشابه‌اش و مواجه‌ام";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "گرهی و مشابهش و مواجهم");
  assert.equal(result.diagnostics.length, 3);
});

test("final-he leaves silent and ambiguous heh forms untouched", () => {
  const input = "خانه‌ای و روزه‌ای و کلبه‌ای";
  const result = run(finalHeRule, input);
  assert.equal(result.diagnostics.length, 0);
});

test("final-he corrects the ezafe mark after pronounced heh to kasra", () => {
  const input = "فرماندهٔ سپاه و گرۀ کور";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "فرماندهِ سپاه و گرهِ کور");
  assert.equal(result.diagnostics.length, 2);
});

test("final-he replaces gan plural after a listed silent-heh stem", () => {
  const input = "کننده‌گان و گرفته‌گان";
  const result = run(finalHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "کنندگان و گرفتگان");
  assert.equal(result.diagnostics.length, 2);
});

test("final-he does not guess the gan plural for unknown or excluded stems", () => {
  const source = { id: "test-final-he", title: "Test", license: "Test data", url: null };
  const lexicon = createLexicon({
    sources: [source],
    entries: [
      { form: "کلبه", sourceId: source.id, features: { finalHe: "silent" } },
      { form: "جزیره", sourceId: source.id, features: { finalHe: "silent" } }
    ]
  });
  const input = "کلبه‌گان و جزیره‌گان";
  assert.equal(run(finalHeRule, input, lexicon).diagnostics.length, 0);
});

test("ezafe-he normalizes the explicit hamza mark after silent heh", () => {
  const input = "خانهٔ من و برنامۀ روزانه و خانهء او";
  const result = run(ezafeHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "خانۀ من و برنامۀ روزانه و خانۀ او");
  assert.equal(result.diagnostics.length, 2);
});

test("ezafe-he converts the spaced yeh forms to the canonical ezafe mark", () => {
  const input = "خانه ی من و خانه‌یِ او";
  const result = run(ezafeHeRule, input);
  assert.equal(applyFixes(input, result.fixes), "خانۀ من و خانۀ او");
  assert.equal(result.diagnostics.length, 2);
});

test("ezafe-he does not rewrite pronounced, ambiguous or unknown final heh", () => {
  const input = "فرماندهٔ سپاه و روزهٔ من و کلبهٔ او";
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
