"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  LEGACY_RULE_SETTINGS,
  UNMAPPED_LEGACY_SETTINGS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
} = require("../core/settings-policy.js");

test("maps each existing independent legacy option to its exact rule IDs", () => {
  const mapped = mapLegacyRuleSettings({
    halfSpaceMiEnabled: false,
    halfSpaceHaEnabled: true,
    halfSpaceBiEnabled: false,
    halfSpaceComparativeEnabled: true,
    halfSpaceHamEnabled: false,
    halfSpaceYaEnabled: true
  });

  assert.equal(mapped["fa.halfspace.mi"], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHaEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceBiEnabled) assert.equal(mapped[id], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceComparativeEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHamEnabled) assert.equal(mapped[id], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceYaEnabled) assert.equal(mapped[id], true);
});

test("leaves absent legacy settings undefined so registry defaults remain effective", () => {
  assert.deepEqual(mapLegacyRuleSettings({}), {});
});

test("does not guess mappings for legacy controls whose behavior is broader or not integrated", () => {
  const mapped = mapLegacyRuleSettings({
    halfSpaceSuffixEnabled: false,
    halfSpaceFixedEnabled: false,
    preferredWordsEnabled: true
  });
  assert.deepEqual(mapped, {});
  assert.deepEqual(UNMAPPED_LEGACY_SETTINGS, [
    "halfSpaceSuffixEnabled",
    "halfSpaceFixedEnabled",
    "preferredWordsEnabled"
  ]);
});

test("review display preferences default to visible and can be disabled independently", () => {
  assert.deepEqual(readReviewPreferences({}), {
    showSuggestions: true,
    showWarnings: true
  });
  assert.deepEqual(readReviewPreferences({
    reviewShowSuggestions: false,
    reviewShowWarnings: true
  }), {
    showSuggestions: false,
    showWarnings: true
  });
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
