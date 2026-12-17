"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const {
  compoundFormsRule,
  REQUIRED_ZWNJ,
  ALTERNATIVE_FORMS,
  CANONICAL_SHORT_FORMS
} = require("../core/rules/compound-forms.js");
const { experimentalRules, analyzeExperimentalRule } = require("../core/experimental-engine.js");

function run(text, mode = "review") {
  return analyzeText(text, {
    registry: createRuleRegistry([compoundFormsRule]),
    mode
  });
}

function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === compoundFormsRule.id);
}

test("corrects only the three explicit silent-heh compounds with required ZWNJ", () => {
  const input = "بهانه گیر، پایه دار، کنارهگیر";
  const result = run(input);
  assert.equal(byRule(result).length, 3);
  assert.equal(
    applyFixes(input, result.fixes),
    "بهانه‌گیر، پایه‌دار، کناره‌گیر"
  );
  assert.ok(byRule(result).every((item) => item.severity === "error" && item.autoFix));
});

test("does not generalize the silent-heh rule to unlisted words", () => {
  for (const input of ["پایدار", "خانه‌دار", "آزاده‌دل"]) {
    assert.equal(byRule(run(input)).length, 0, input);
  }
});

test("proper-name compounds offer the exact book forms without auto-fixing", () => {
  const input = "تهران گردی، حافظ پژوهی، سعدی صفت، عیسی دم";
  const reports = byRule(run(input));
  assert.equal(reports.length, 4);
  for (const report of reports) {
    assert.equal(report.severity, "suggestion");
    assert.equal(report.autoFix, null);
    assert.equal(report.replacements.length, 1);
  }
});

test("compound-adjective examples are suggestions, not forced normalization", () => {
  const input = "اجل رسیده، پر فروش، حق شناس، یاری دهنده";
  const reports = byRule(run(input));
  assert.equal(reports.length, 4);
  assert.ok(reports.every((item) => item.autoFix === null));
  assert.ok(reports.every((item) => item.replacements.length === 1));
});

test("already accepted forms and lexicalized short forms are preserved", () => {
  const accepted = [
    "تهران‌گردی", "حافظ‌پژوهی",
    ...CANONICAL_SHORT_FORMS
  ].join("، ");
  assert.equal(byRule(run(accepted)).length, 0);
});

test("uses the exact second-edition source metadata for printed page 68", () => {
  assert.equal(compoundFormsRule.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(compoundFormsRule.source.locator, "ص ۶۸، بندهای ۱۱ تا ۱۳: ترکیب با های غیرملفوظ، اسم خاص و صفت مرکب");
  assert.equal(compoundFormsRule.source.url, undefined);
});

test("covers the exact compound-adjective examples printed in clause 13", () => {
  const expected = [
    ["اجل رسیده", "اجل‌رسیده"],
    ["اخلال کننده", "اخلال‌کننده"],
    ["از خدا بی خبر", "ازخدابی‌خبر"],
    ["از ما بهتران", "ازمابهتران"],
    ["بادمجان دورقاب چین", "بادمجان‌دورقاب‌چین"],
    ["پاک دامن", "پاک‌دامن"],
    ["پاک رأی", "پاک‌رأی"],
    ["پر رفت و آمد", "پررفت‌وآمد"],
    ["پر فروش", "پرفروش"],
    ["تمام وقت", "تمام‌وقت"],
    ["حق شناس", "حق‌شناس"],
    ["حقیقت جو", "حقیقت‌جو"],
    ["خوش برخورد", "خوش‌برخورد"],
    ["درس خوان", "درس‌خوان"],
    ["زمین خوار", "زمین‌خوار"],
    ["سیه چشم", "سیه‌چشم"],
    ["شاه نشین", "شاه‌نشین"],
    ["عافیت طلب", "عافیت‌طلب"],
    ["مصلحت بین", "مصلحت‌بین"],
    ["نمک پرورده", "نمک‌پرورده"],
    ["نیک بخت", "نیک‌بخت"],
    ["یاری دهنده", "یاری‌دهنده"]
  ];
  for (const [trigger, replacement] of expected) {
    const entry = ALTERNATIVE_FORMS.find((item) => item.trigger === trigger);
    assert.deepEqual(entry?.replacements, [replacement], trigger);
  }
});

test("all alternatives are distinct and every required form has a source", () => {
  for (const entry of ALTERNATIVE_FORMS) {
    assert.equal(new Set(entry.replacements).size, entry.replacements.length, entry.trigger);
  }
  assert.equal(REQUIRED_ZWNJ.length, 6);
  assert.ok(byRule(run("بهانه گیر"))[0].source.locator.includes("۶۸"));
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 بهانه گیر";
  const reports = byRule(run(input));
  assert.equal(reports.length, 1);
  assert.equal(input.slice(reports[0].start, reports[0].end), "بهانه گیر");
});

test("registers the page-68 rule for both typing and review", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === compoundFormsRule.id));
  for (const mode of ["typing", "review"]) {
    const result = analyzeExperimentalRule("بهانه گیر", compoundFormsRule.id, { mode });
    assert.equal(result.fixes.length, 1, mode);
    assert.equal(result.fixes[0].replacement, "بهانه‌گیر", mode);
  }
  const suggestion = analyzeExperimentalRule("تهران گردی", compoundFormsRule.id, { mode: "typing" });
  assert.equal(suggestion.fixes.length, 0);
  assert.equal(suggestion.diagnostics.length, 0);
});

test("does not match a required-ZWNJ example inside a ZWNJ-connected word", () => {
  assert.equal(byRule(run("پیش‌بهانه گیر")).length, 0);
});
