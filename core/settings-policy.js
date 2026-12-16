"use strict";

/*
 * Central policy adapter between legacy options storage and stable rule IDs.
 * This module is deliberately review-only: it does not authorize automatic fixes.
 */
const SPELLING_RULE_SETTINGS = Object.freeze({
  preferredWordsEnabled: Object.freeze(["fa.spellings.culture-dictionary"]),
  bookPreferredSpellingsEnabled: Object.freeze(["fa.spellings.book-approved-general"])
});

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
  fixedCompoundsEnabled: Object.freeze([
    "fa.compounds.explicit-examples",
    "fa.compounds.page68-explicit-forms",
    "fa.compounds.pages69-70-explicit-forms",
    "fa.compounds.prepositions-conjunctions"
  ])
});

/*
 * These stored controls are intentionally not mapped yet:
 * - halfSpaceSuffixEnabled: the single copula-attachment rule also handles
 *   possessives, mediators and indefinite-ya forms; disabling it would exceed
 *   the legacy control's stated scope.
 * - yayeNakerahEnabled: indefinite-ya handling is currently embedded in that
 *   same broad rule, so a safe independent toggle needs a rule split first.
 */
const UNMAPPED_LEGACY_SETTINGS = Object.freeze([
  "halfSpaceSuffixEnabled",
  "yayeNakerahEnabled"
]);

function mapLegacyRuleSettings(storage = {}) {
  if (!storage || typeof storage !== "object" || Array.isArray(storage)) {
    throw new TypeError("storage settings must be an object");
  }
  const ruleSettings = {};
  const mappings = [...Object.entries(LEGACY_RULE_SETTINGS), ...Object.entries(SPELLING_RULE_SETTINGS)];
  for (const [legacyKey, ruleIds] of mappings) {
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
  if (!Array.isArray(diagnostics)) throw new TypeError("diagnostics must be an array");
  const showSuggestions = preferences.showSuggestions !== false;
  const showWarnings = preferences.showWarnings !== false;
  return diagnostics.filter((diagnostic) => {
    if (!diagnostic || typeof diagnostic !== "object") return false;
    if (diagnostic.severity === "suggestion") return showSuggestions;
    if (diagnostic.severity === "warning") return showWarnings;
    return true;
  });
}

module.exports = {
  LEGACY_RULE_SETTINGS,
  SPELLING_RULE_SETTINGS,
  UNMAPPED_LEGACY_SETTINGS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
};
