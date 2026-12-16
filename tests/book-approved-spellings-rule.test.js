"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const data = require("../data/book-approved-spellings.json");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { analyzeExperimentalText, analyzeExperimentalRule, experimentalRules } = require("../core/experimental-engine.js");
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

test("suggests the unique preferred form without applying any automatic fix", () => {
  const input = "اطاق، بلیط، ذغال، ملیارد";
  const result = run(input);
  const reports = byRule(result);
  assert.equal(reports.length, 4);
  assert.deepEqual(reports.map((item) => item.replacements[0]), [
    "اتاق", "بلیت", "زغال", "میلیارد"
  ]);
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

test("matches whole words only and preserves punctuation and UTF-16 offsets", () => {
  const input = "😀 (اطاق)، بلیط‌فروشی، اما ذغال!";
  const result = run(input);
  assert.equal(byRule(result).length, 2);
  assert.equal(input.slice(byRule(result)[0].start, byRule(result)[0].end), "اطاق");
  assert.equal(input.slice(byRule(result)[1].start, byRule(result)[1].end), "ذغال");
  assert.equal(result.fixes.length, 0);
});

test("runs only in review mode", () => {
  assert.equal(byRule(run("اطاق", "review")).length, 1);
  assert.equal(byRule(run("اطاق", "typing")).length, 0);
});

test("honors the independent book-spelling preference", () => {
  const input = "اطاق";
  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ bookPreferredSpellingsEnabled: true })
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ bookPreferredSpellingsEnabled: false })
  });
  assert.ok(enabled.diagnostics.some((item) => item.ruleId === bookApprovedSpellingsRule.id));
  assert.ok(disabled.diagnostics.every((item) => item.ruleId !== bookApprovedSpellingsRule.id));
});

test("attributes every suggestion to the book's general multi-spelling appendix", () => {
  const result = analyzeBookApprovedSpellings("اطاق");
  assert.equal(result.length, 1);
  assert.equal(result[0].source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(result[0].source.locator, "ص ۷۵–۸۳، فهرست واژه‌های عامّ دو یا چنداملایی");
  assert.ok(result[0].source.url.includes("Dastour-e-Khat"));
});

test("registers the rule in the experimental engine", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === bookApprovedSpellingsRule.id));
  const result = analyzeExperimentalRule("اطاق", bookApprovedSpellingsRule.id, { mode: "review" });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.fixes.length, 0);
});
