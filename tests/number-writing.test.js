"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { numberWritingRule, NUMBER_ENTRIES } = require("../core/rules/number-writing.js");
const { analyzeExperimentalText, analyzeExperimentalRule, experimentalRules } = require("../core/experimental-engine.js");

function run(text, mode = "review") {
  return analyzeText(text, {
    registry: createRuleRegistry([numberWritingRule]),
    mode
  });
}
function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === numberWritingRule.id);
}

test("contains only explicit examples from printed pages 67–68", () => {
  assert.equal(numberWritingRule.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(numberWritingRule.source.locator, "ص ۶۷–۶۸، قواعد عددنویسی");
  assert.equal(numberWritingRule.source.url, undefined);
  assert.ok(NUMBER_ENTRIES.length > 0);
  assert.ok(NUMBER_ENTRIES.every((entry) => ["compound", "cardinal", "waw-cardinal", "ordinal", "fraction"].includes(entry.kind)));
});

test("uses full spaces in listed numbers containing waw", () => {
  const input = "بیست‌ویک، نود وپنج، یک‌صد‌وپنجاه‌ونه، هزارودویست و شصت و سه";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(
    applyFixes(input, result.fixes),
    "بیست و یک، نود و پنج، یک‌صد و پنجاه و نه، هزار و دویست و شصت و سه"
  );
});

test("uses full spaces in listed ordinal numbers", () => {
  const input = "بیست‌وسوم، سی‌ویکمین، یک‌صد‌وچهل‌وچهارم، دوهزاروشش‌صدمین";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(
    applyFixes(input, result.fixes),
    "بیست و سوم، سی و یکمین، یک‌صد و چهل و چهارم، دوهزار و شش‌صدمین"
  );
});

test("uses half-space or connected spelling in listed fractions", () => {
  const input = "یک چهارم، دو پنجم، چهار ششم، هفت دهم";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(
    applyFixes(input, result.fixes),
    "یک‌چهارم، دوپنجم، چهارششم، هفت‌دهم"
  );
});

test("handles explicitly listed numbers without waw and preserves accepted alternatives", () => {
  const input = "یک صد، چهار صد، شش صد، هفت صد، هشت صد، دو هزار، یازده هزار، یک میلیون، صد میلیارد";
  const result = run(input);
  assert.equal(byRule(result).length, 9);
  assert.equal(
    applyFixes(input, result.fixes),
    "یک‌صد، چهارصد، شش‌صد، هفت‌صد، هشت‌صد، دوهزار، یازده‌هزار، یک‌میلیون، صدمیلیارد"
  );
  assert.equal(byRule(run("یکصد، ششصد، هفتصد، هشتصد")).length, 0);
});

test("autofixes unambiguous age compounds and keeps context-sensitive number phrases as suggestions", () => {
  const input = "۴۷ سالگی، پنج تن، پنج لایه، دوهزار و پانصد ساله، ده پانزده، ده چرخ، سی سالگی، نه فلک، هشت بهشت، هفت گنبد، یک خوابه";
  const result = run(input);
  assert.equal(byRule(result).length, 11);
  assert.equal(byRule(result).filter((item) => item.autoFix).length, 2);
  assert.equal(byRule(result).filter((item) => item.severity === "suggestion").length, 9);
  assert.equal(result.fixes.length, 2);
  assert.equal(applyFixes(input, result.fixes), "۴۷سالگی، پنج تن، پنج لایه، دوهزار و پانصد ساله، ده پانزده، ده چرخ، سی‌سالگی، نه فلک، هشت بهشت، هفت گنبد، یک خوابه");
});

test("does not generalize to unlisted numbers or Latin digits", () => {
  const input = "۴۸ سالگی، 47 سالگی، هفده‌سی‌ام، بیست‌ودو، پانزده هزار، هفت فلک، شش دانگ، چهار پنجم، شش بهشت، دوازده و نیم";
  assert.equal(byRule(run(input)).length, 0);
});

test("preserves punctuation, emoji, and UTF-16 offsets", () => {
  const input = "😀 (بیست‌وسوم)، اما یک چهارم!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "😀 (بیست و سوم)، اما یک‌چهارم!");
  for (const item of byRule(result)) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("number-writing safe fixes are available in typing mode", () => {
  const cases = [
    ["بیست‌ویک", "بیست و یک"],
    ["یک صد", "یک‌صد"],
    ["دو پنجم", "دوپنجم"]
  ];
  for (const [input, expected] of cases) {
    const result = analyzeExperimentalRule(input, numberWritingRule.id, { mode: "typing" });
    assert.equal(result.fixes.length, 1, input);
    assert.equal(result.fixes[0].replacement, expected, input);
  }
  const contextual = analyzeExperimentalRule("پنج تن", numberWritingRule.id, { mode: "typing" });
  assert.equal(contextual.fixes.length, 0);
  assert.equal(contextual.diagnostics.length, 0);
});

test("registers the number-writing rule in the experimental engine", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === numberWritingRule.id));
  const result = analyzeExperimentalText("بیست‌وسوم و یک چهارم", { mode: "review" });
  const reports = result.diagnostics.filter((item) => item.ruleId === numberWritingRule.id);
  assert.equal(reports.length, 2);
});

test("does not match a number example inside a ZWNJ-connected word", () => {
  assert.equal(byRule(run("پیش‌۴۷ سالگی")).length, 0);
});
