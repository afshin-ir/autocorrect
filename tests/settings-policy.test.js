"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  OFFICIAL_RULE_IDS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
} = require("../core/settings-policy.js");

test("official orthography rules cannot be disabled by legacy stored preferences", () => {
  const staleSettings = {
    officialRulesEnabled: false,
    halfSpaceMiEnabled: false,
    halfSpaceHaEnabled: false,
    halfSpaceSuffixEnabled: false,
    halfSpaceBiEnabled: false,
    halfSpaceComparativeEnabled: false,
    halfSpaceHamEnabled: false,
    yayeNakerahEnabled: false,
    fixedCompoundsEnabled: false
  };
  assert.deepEqual(mapLegacyRuleSettings(staleSettings), {});

  const { analyzeExperimentalText } = require("../core/experimental-engine.js");
  const result = analyzeExperimentalText("می شود؛ ابن سینا", {
    mode: "review",
    settings: mapLegacyRuleSettings(staleSettings)
  });
  for (const id of ["fa.halfspace.mi", "fa.compounds.explicit-examples"]) {
    assert.ok(result.diagnostics.some((item) => item.ruleId === id), id);
  }
  assert.ok(OFFICIAL_RULE_IDS.includes("fa.halfspace.mi"));
});

test("the culture spelling preference remains independent and optional", () => {
  assert.deepEqual(mapLegacyRuleSettings({ preferredWordsEnabled: true }), {
    "fa.spellings.culture-dictionary": true
  });
  assert.deepEqual(mapLegacyRuleSettings({ preferredWordsEnabled: false }), {
    "fa.spellings.culture-dictionary": false
  });
  assert.deepEqual(mapLegacyRuleSettings({}), {});
});

test("review display preferences default to visible and can be disabled independently", () => {
  assert.deepEqual(readReviewPreferences({}), { showSuggestions: true, showWarnings: true });
  assert.deepEqual(readReviewPreferences({
    reviewShowSuggestions: false,
    reviewShowWarnings: true
  }), { showSuggestions: false, showWarnings: true });
});

test("hiding suggestions or warnings never hides errors", () => {
  const diagnostics = [
    { severity: "error", text: "خطا" },
    { severity: "warning", text: "ابهام" },
    { severity: "suggestion", text: "صورت مرجح" }
  ];
  assert.deepEqual(
    filterReviewDiagnostics(diagnostics, { showSuggestions: false, showWarnings: false }),
    [diagnostics[0]]
  );
});

test("rejects malformed settings and diagnostics input", () => {
  assert.throws(() => mapLegacyRuleSettings(null), TypeError);
  assert.throws(() => readReviewPreferences([]), TypeError);
  assert.throws(() => filterReviewDiagnostics(null), TypeError);
});
