"use strict";

/*
 * Central policy adapter between legacy options storage and stable rule IDs.
 * This module is deliberately review-only: it does not authorize automatic fixes.
 */

const LEGACY_RULE_SETTINGS = Object.freeze({
  halfSpaceMiEnabled: Object.freeze(["fa.halfspace.mi"]),
  halfSpaceHaEnabled: Object.freeze([
    "fa.halfspace.plural-ha-spacing",
    "fa.halfspace.plural-ha-required",
    "fa.halfspace.plural-ha-recommended"
  ]),
  halfSpaceBiEnabled: Object.freeze([
    "fa.halfspace.prefix-bi",
    "fa.halfspace.prefix-bi-ambiguous"
  ]),
  halfSpaceComparativeEnabled: Object.freeze([
    "fa.halfspace.suffix-comparative",
    "fa.halfspace.suffix-comparative-ambiguous"
  ]),
  halfSpaceHamEnabled: Object.freeze([
    "fa.halfspace.prefix-ham",
    "fa.halfspace.prefix-ham-ambiguous"
  ]),
  halfSpaceYaEnabled: Object.freeze([
    "fa.halfspace.indefinite-ya-after-he",
    "fa.suffix.giy-lexicalized"
  ])
});

/*
 * These legacy controls are intentionally not mapped yet:
 * - halfSpaceSuffixEnabled: the current copula-attachment rule combines
 *   several behaviors and is broader than the old UI description.
 * - halfSpaceFixedEnabled: no equivalent experimental rule is registered.
 * - preferredWordsEnabled: preferred-word diagnostics are not yet integrated.
 */
const UNMAPPED_LEGACY_SETTINGS = Object.freeze([
  "halfSpaceSuffixEnabled",
  "halfSpaceFixedEnabled",
  "preferredWordsEnabled"
]);

function mapLegacyRuleSettings(storage = {}) {
  if (!storage || typeof storage !== "object" || Array.isArray(storage)) {
    throw new TypeError("storage settings must be an object");
  }

  const ruleSettings = {};
  for (const [legacyKey, ruleIds] of Object.entries(LEGACY_RULE_SETTINGS)) {
    if (typeof storage[legacyKey] !== "boolean") continue;
    for (const ruleId of ruleIds) ruleSettings[ruleId] = storage[legacyKey];
  }
  return ruleSettings;
}

function readReviewPreferences(storage = {}) {
  if (!storage || typeof storage !== "object" || Array.isArray(storage)) {
    throw new TypeError("storage settings must be an object");
  }
  return Object.freeze({
    showSuggestions: storage.reviewShowSuggestions !== false,
    showWarnings: storage.reviewShowWarnings !== false
  });
}

function filterReviewDiagnostics(diagnostics, preferences = {}) {
  if (!Array.isArray(diagnostics)) {
    throw new TypeError("diagnostics must be an array");
  }
  const showSuggestions = preferences.showSuggestions !== false;
  const showWarnings = preferences.showWarnings !== false;

  return diagnostics.filter((diagnostic) => {
    if (!diagnostic || typeof diagnostic !== "object") return false;
    if (diagnostic.severity === "suggestion") return showSuggestions;
    if (diagnostic.severity === "warning") return showWarnings;
    // Errors remain visible regardless of optional review-display preferences.
    return true;
  });
}

module.exports = {
  LEGACY_RULE_SETTINGS,
  UNMAPPED_LEGACY_SETTINGS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
};
