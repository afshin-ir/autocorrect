"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const {
  compoundSyntaxRule,
  analyzeCompoundSyntax,
  SUGGESTIONS,
  ACCEPTED_JOINED_EXCEPTIONS,
  ACCEPTED_ZWNJ_EXCEPTIONS,
  CONTEXTUAL_LEXICALIZED_NOUNS
} = require("../core/rules/compound-syntax.js");
const { experimentalRules, analyzeExperimentalRule } = require("../core/experimental-engine.js");

function run(text) {
  return analyzeText(text, {
    registry: createRuleRegistry([compoundSyntaxRule]),
    mode: "review"
  });
}

function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === compoundSyntaxRule.id);
}

test("all exact page-69 and page-70 examples are represented", () => {
  for (const entry of SUGGESTIONS) {
    const reports = byRule(run(entry.trigger));
    assert.equal(reports.length, 1, entry.trigger);
    assert.equal(reports[0].severity, entry.group === "compound-verb" ? "error" : "suggestion", entry.trigger);
    assert.equal(Boolean(reports[0].autoFix), entry.group === "compound-verb", entry.trigger);
    assert.deepEqual(reports[0].replacements, entry.replacements, entry.trigger);
    assert.ok(reports[0].source.locator.includes("۶۹–۷۰"), entry.trigger);
  }
});

test("full-space ezafe compounds offer both permitted written forms", () => {
  const cases = [
    ["آب لیمو", ["آب‌لیمو", "آبلیمو"]],
    ["تخم مرغ", ["تخم‌مرغ", "تخممرغ"]],
    ["صورت جلسه", ["صورت‌جلسه", "صورتجلسه"]]
  ];
  for (const [input, expected] of cases) {
    const report = byRule(run(input))[0];
    assert.deepEqual(report.replacements, expected);
  }
});

test("compound and group verbs are automatically restored to the required full spaces", () => {
  const input = "اختصاص‌دادن، به‌دست‌آوردن، جابه‌جاکردن، سخن‌گفتن";
  const reports = byRule(run(input));
  assert.equal(reports.length, 4);
  assert.deepEqual(
    reports.map((item) => item.replacements[0]),
    ["اختصاص دادن", "به دست آوردن", "جابه‌جا کردن", "سخن گفتن"]
  );
  assert.ok(reports.every((item) => item.severity === "error" && item.autoFix));
});

test("derivatives of compound verbs are suggestions, not forced normalization", () => {
  const reports = byRule(run("آشتی کنان، بازسازی شده، برون سپاری، فیلم برداری"));
  assert.equal(reports.length, 4);
  assert.ok(reports.every((item) => item.severity === "suggestion"));
  assert.ok(reports.every((item) => item.autoFix === null));
});

test("preserves lexicalized exceptions and joined forms cited by the rulebook", () => {
  const input = [
    ...ACCEPTED_JOINED_EXCEPTIONS,
    ...ACCEPTED_ZWNJ_EXCEPTIONS,
    "یاری‌دهنده", "یاریدهنده",
    "آبلیمو", "آب‌لیمو", "تخممرغ", "تخم‌مرغ",
    "برونداد", "پسماند", "پیشرفت", "چشمداشت", "رویداد", "عملکرد", "گرامیداشت",
    "در باغ", "دوست صمیمی", "نامهٔ من"
  ].join("، ");
  assert.equal(byRule(run(input)).length, 0);
});

test("preserves the six exact joined forms whose second component begins with آ", () => {
  for (const word of ["پساب", "خوشاب", "دستاس", "زهاب", "گلاب", "مهاب"]) {
    assert.ok(ACCEPTED_JOINED_EXCEPTIONS.includes(word), word);
    assert.equal(byRule(run(word)).length, 0, word);
  }
  assert.ok(!ACCEPTED_JOINED_EXCEPTIONS.includes("گالب"));
});

test("keeps the page-70 derivative یاری‌دهنده as a single listed example", () => {
  assert.equal(SUGGESTIONS.filter((entry) => entry.trigger === "یاری دهنده").length, 1);
});

test("does not guess between lexicalized nouns and ordinary verb phrases", () => {
  for (const item of CONTEXTUAL_LEXICALIZED_NOUNS) {
    assert.equal(byRule(run(item.ambiguousSequence)).length, 0, item.ambiguousSequence);
  }
});

test("does not generalize to unlisted phrases or ordinary ezafe groups", () => {
  for (const input of ["آب پرتقال", "دوست قدیمی", "خانه بزرگ", "سخن تازه"]) {
    assert.equal(byRule(run(input)).length, 0, input);
  }
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 آب لیمو";
  const reports = byRule(run(input));
  assert.equal(reports.length, 1);
  assert.equal(input.slice(reports[0].start, reports[0].end), "آب لیمو");
});

test("registers the page-69–70 rule for typing and review", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === compoundSyntaxRule.id));
  const review = analyzeExperimentalRule("آب لیمو", compoundSyntaxRule.id, { mode: "review" });
  assert.equal(review.diagnostics.length, 1);
  assert.equal(review.fixes.length, 0);
  const typing = analyzeExperimentalRule("آب لیمو", compoundSyntaxRule.id, { mode: "typing" });
  assert.equal(typing.diagnostics.length, 0);
  const verbTyping = analyzeExperimentalRule("اختصاص‌دادن", compoundSyntaxRule.id, { mode: "typing" });
  assert.equal(verbTyping.fixes.length, 1);
  assert.equal(verbTyping.fixes[0].replacement, "اختصاص دادن");
});

test("attributes every report to the second edition and the correct printed pages", () => {
  const report = byRule(run("آب لیمو"))[0];
  assert.equal(report.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(report.source.locator, "ص ۶۹–۷۰، ترکیب‌های اضافی، مصدرهای مرکب و گروهی و مشتق‌های آن‌ها");
  assert.equal(report.source.url, undefined);
});

test("does not match an ezafe example inside a ZWNJ-connected word", () => {
  assert.equal(byRule(run("پیش‌آب لیمو")).length, 0);
});
