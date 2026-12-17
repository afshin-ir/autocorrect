"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  OFFICIAL_RULE_IDS,
  LEGACY_RULE_SETTINGS,
  SPELLING_RULE_SETTINGS,
  UNMAPPED_LEGACY_SETTINGS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
} = require("../core/settings-policy.js");

test("maps each independent legacy option to its exact rule IDs", () => {
  const mapped = mapLegacyRuleSettings({
    halfSpaceMiEnabled: false,
    halfSpaceHaEnabled: true,
    halfSpaceBiEnabled: false,
    halfSpaceComparativeEnabled: true,
    halfSpaceHamEnabled: false,
    fixedCompoundsEnabled: true,
    bookPreferredSpellingsEnabled: false,
    preferredWordsEnabled: true
  });
  assert.equal(mapped["fa.halfspace.mi"], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHaEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceBiEnabled) assert.equal(mapped[id], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceComparativeEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHamEnabled) assert.equal(mapped[id], false);
  for (const id of [
    "fa.compounds.explicit-examples",
    "fa.compounds.page68-explicit-forms",
    "fa.compounds.pages69-70-explicit-forms",
    "fa.compounds.prepositions-conjunctions"
  ]) assert.equal(mapped[id], true);
  assert.equal(mapped["fa.spellings.book-approved-general"], false);
  assert.equal(mapped["fa.spellings.culture-dictionary"], true);
  assert.deepEqual(SPELLING_RULE_SETTINGS.bookPreferredSpellingsEnabled, ["fa.spellings.book-approved-general"]);
});

test("maps the optional culture spelling checkbox to a suggestion-only rule", () => {
  const mapped = mapLegacyRuleSettings({ preferredWordsEnabled: true });
  assert.equal(mapped["fa.spellings.culture-dictionary"], true);
  assert.deepEqual(mapLegacyRuleSettings({ preferredWordsEnabled: false }), {
    "fa.spellings.culture-dictionary": false
  });
});

test("the master official-rules switch disables every book-based rule without disabling the culture dictionary", () => {
  const mapped = mapLegacyRuleSettings({
    officialRulesEnabled: false,
    halfSpaceMiEnabled: true,
    bookPreferredSpellingsEnabled: true,
    preferredWordsEnabled: true
  });
  for (const id of OFFICIAL_RULE_IDS) assert.equal(mapped[id], false, id);
  assert.equal(mapped["fa.spellings.culture-dictionary"], true);

  const { analyzeExperimentalText } = require("../core/experimental-engine.js");
  const result = analyzeExperimentalText("یک صد؛ طاوس؛ از جهت", {
    mode: "review",
    settings: mapLegacyRuleSettings({ officialRulesEnabled: false })
  });
  assert.equal(result.diagnostics.filter((item) => OFFICIAL_RULE_IDS.includes(item.ruleId)).length, 0);
});

test("the master switch preserves granular preferences when enabled", () => {
  const mapped = mapLegacyRuleSettings({
    officialRulesEnabled: true,
    halfSpaceMiEnabled: false
  });
  assert.equal(mapped["fa.halfspace.mi"], false);
  assert.equal(mapped["fa.numbers.explicit-examples"], undefined);
  assert.equal(mapped["fa.spellings.culture-dictionary"], undefined);
});

test("keeps registry defaults when no legacy setting is stored", () => {
  assert.deepEqual(mapLegacyRuleSettings({}), {});
});

test("the compound preference controls every compound rule in review mode", () => {
  const { analyzeExperimentalText } = require("../core/experimental-engine.js");
  const input = "ایخدا؛ بهانه گیر؛ آب لیمو؛ از جهت";
  const compoundRuleIds = [
    "fa.compounds.explicit-examples",
    "fa.compounds.page68-explicit-forms",
    "fa.compounds.pages69-70-explicit-forms",
    "fa.compounds.prepositions-conjunctions"
  ];
  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ fixedCompoundsEnabled: true })
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ fixedCompoundsEnabled: false })
  });
  for (const id of compoundRuleIds) {
    assert.ok(enabled.diagnostics.some((item) => item.ruleId === id), id);
    assert.ok(disabled.diagnostics.every((item) => item.ruleId !== id), id);
  }
});

test("mapped legacy half-space switches actually enable and disable their review rules", () => {
  const { analyzeExperimentalText } = require("../core/experimental-engine.js");
  const input = "می شود";
  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ halfSpaceMiEnabled: true })
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ halfSpaceMiEnabled: false })
  });
  assert.ok(enabled.diagnostics.some((item) => item.ruleId === "fa.halfspace.mi"));
  assert.ok(disabled.diagnostics.every((item) => item.ruleId !== "fa.halfspace.mi"));
});

test("maps the suffix and indefinite-ya checkboxes to independent analyzer scopes", () => {
  const suffixOnly = mapLegacyRuleSettings({
    halfSpaceSuffixEnabled: true,
    yayeNakerahEnabled: false
  });
  assert.equal(suffixOnly["fa.vajban.copula-attachment"], true);
  assert.equal(suffixOnly["fa.halfspace.indefinite-ya-ambiguous"], false);
  assert.equal(suffixOnly["legacy.halfSpaceSuffixEnabled"], true);
  assert.equal(suffixOnly["legacy.yayeNakerahEnabled"], false);

  const yaOnly = mapLegacyRuleSettings({
    halfSpaceSuffixEnabled: false,
    yayeNakerahEnabled: true
  });
  assert.equal(yaOnly["fa.vajban.copula-attachment"], true);
  assert.equal(yaOnly["fa.halfspace.indefinite-ya-ambiguous"], true);
  assert.equal(yaOnly["legacy.halfSpaceSuffixEnabled"], false);
  assert.equal(yaOnly["legacy.yayeNakerahEnabled"], true);

  const bothOff = mapLegacyRuleSettings({
    halfSpaceSuffixEnabled: false,
    yayeNakerahEnabled: false
  });
  assert.equal(bothOff["fa.vajban.copula-attachment"], false);
  assert.equal(bothOff["fa.halfspace.indefinite-ya-ambiguous"], false);
  assert.equal(UNMAPPED_LEGACY_SETTINGS.length, 0);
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
