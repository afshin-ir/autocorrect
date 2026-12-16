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

test("maps each independent legacy option to its exact rule IDs", () => {
  const mapped = mapLegacyRuleSettings({
    halfSpaceMiEnabled: false,
    halfSpaceHaEnabled: true,
    halfSpaceBiEnabled: false,
    halfSpaceComparativeEnabled: true,
    halfSpaceHamEnabled: false
  });
  assert.equal(mapped["fa.halfspace.mi"], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHaEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceBiEnabled) assert.equal(mapped[id], false);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceComparativeEnabled) assert.equal(mapped[id], true);
  for (const id of LEGACY_RULE_SETTINGS.halfSpaceHamEnabled) assert.equal(mapped[id], false);
});

test("keeps registry defaults when no legacy setting is stored", () => {
  assert.deepEqual(mapLegacyRuleSettings({}), {});
});

test("does not map broad or not-yet-integrated legacy controls", () => {
  const mapped = mapLegacyRuleSettings({
    halfSpaceSuffixEnabled: false,
    yayeNakerahEnabled: false,
    fixedCompoundsEnabled: false,
    preferredWordsEnabled: true
  });
  assert.deepEqual(mapped, {});
  assert.deepEqual(UNMAPPED_LEGACY_SETTINGS, [
    "halfSpaceSuffixEnabled",
    "yayeNakerahEnabled",
    "fixedCompoundsEnabled",
    "preferredWordsEnabled"
  ]);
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
