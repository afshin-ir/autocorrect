"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const data = require("../data/book-approved-spellings.json");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { analyzeExperimentalText, experimentalRules } = require("../core/experimental-engine.js");
const { mapLegacyRuleSettings } = require("../core/settings-policy.js");
const {
  bookApprovedSpellingsRule,
  analyzeBookApprovedSpellings,
  safeEntries,
  candidateEntries
} = require("../core/rules/book-approved-spellings.js");

function run(text, mode = "review", enabled = true) {
  return analyzeText(text, {
    registry: createRuleRegistry([bookApprovedSpellingsRule]),
    mode,
    settings: { [bookApprovedSpellingsRule.id]: enabled }
  });
}
function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === bookApprovedSpellingsRule.id);
}

test("limits suggestions to the unambiguous single-preferred general entries", () => {
  assert.equal(candidateEntries.length, 104);
  assert.equal(safeEntries.length, 104);
  assert.ok(safeEntries.every((entry) => entry.preferred && entry.forms.length >= 2));
});

test("never suggests a general-word variant that is also a proper name", () => {
  const properNameForms = new Set(data.proper_names.flatMap((entry) => entry.forms));
  assert.ok(safeEntries.every((entry) => entry.forms.every((form) => !properNameForms.has(form))));
  assert.ok(!safeEntries.some((entry) => entry.forms.includes("تارم") || entry.forms.includes("طارم")));
});

test("does not warn on a permitted spelling merely because another form is preferred", () => {
  const input = "اطاق، بلیط، ذغال، ملیارد";
  const result = run(input);
  const reports = byRule(result);
  assert.equal(reports.length, 0);
  assert.deepEqual(reports, []);
  assert.ok(reports.every((item) => item.severity === "suggestion" && item.autoFix === null));
  assert.equal(result.fixes.length, 0);
});

test("does not suggest among multiple preferred, semantic, historical, or proper-name forms", () => {
  const input = "تبرزد، طبرزد، توفان، طوفان، تاس، طاس، تراز، طراز، سوک، سوگ، آغا، طهران، تارم";
  assert.equal(byRule(run(input)).length, 0);
});

test("does not report proper names from the separate proper-name appendix", () => {
  const input = "طهران، اسلامبول، طهمورث، طوس، طهران";
  assert.equal(byRule(run(input)).length, 0);
});

test("does not produce diagnostics for permitted forms in any text position", () => {
  const input = "😀 (اطاق)، بلیط‌فروشی، اما ذغال!";
  const result = run(input);
  assert.equal(byRule(result).length, 0);
  assert.equal(result.fixes.length, 0);
});

test("runs only in review mode", () => {
  assert.equal(byRule(run("اطاق", "review")).length, 0);
  assert.equal(byRule(run("اطاق", "typing")).length, 0);
});

test("legacy preference cannot reactivate optional book spellings", () => {
  const input = "اطاق";
  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ bookPreferredSpellingsEnabled: true })
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ bookPreferredSpellingsEnabled: false })
  });
  assert.ok(enabled.diagnostics.every((item) => item.ruleId !== bookApprovedSpellingsRule.id));
  assert.ok(disabled.diagnostics.every((item) => item.ruleId !== bookApprovedSpellingsRule.id));
});

test("retains the appendix data but does not diagnose optional spelling preferences", () => {
  const result = analyzeBookApprovedSpellings("اطاق");
  assert.equal(result.length, 0);
  assert.equal(bookApprovedSpellingsRule.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(bookApprovedSpellingsRule.source.locator, "ص ۷۵–۸۳، فهرست واژه‌های عامّ دو یا چنداملایی");
  assert.equal(bookApprovedSpellingsRule.source.url, undefined);
});

test("keeps optional appendix data outside the active rule registry", () => {
  assert.equal(experimentalRules.some((rule) => rule.id === bookApprovedSpellingsRule.id), false);
  const result = analyzeExperimentalText("اطاق", { mode: "review" });
  assert.equal(result.diagnostics.some((item) => item.ruleId === bookApprovedSpellingsRule.id), false);
  assert.equal(result.fixes.length, 0);
});
