"use strict";

/*
 * Central policy adapter between legacy options storage and stable rule IDs.
 * This module is deliberately review-only: it does not authorize automatic fixes.
 */
const OFFICIAL_RULE_IDS = Object.freeze([
  "fa.halfspace.mi",
  "fa.halfspace.plural-ha-spacing",
  "fa.halfspace.plural-ha-required",
  "fa.halfspace.plural-ha-recommended",
  "fa.halfspace.prefix-bi",
  "fa.halfspace.prefix-bi-ambiguous",
  "fa.halfspace.suffix-comparative",
  "fa.halfspace.suffix-comparative-ambiguous",
  "fa.halfspace.prefix-ham",
  "fa.halfspace.prefix-ham-ambiguous",
  "fa.halfspace.indefinite-ya-after-heh",
  "fa.halfspace.indefinite-ya-ambiguous",
  "fa.vajban.copula-attachment",
  "fa.halfspace.verbal-suffix",
  "fa.suffix.giy-lexicalized",
  "fa.compounds.explicit-examples",
  "fa.compounds.page68-explicit-forms",
  "fa.compounds.pages69-70-explicit-forms",
  "fa.compounds.prepositions-conjunctions",
  "fa.numbers.explicit-examples",
  "fa.orthography.double-waw-explicit-examples",
  "fa.spellings.book-approved-general"
]);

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
 * The legacy suffix and indefinite-ya checkboxes share one broad analyzer.
 * Keep their scopes independent inside its context while enabling the analyzer
 * whenever either family is enabled.
 */
const UNMAPPED_LEGACY_SETTINGS = Object.freeze([]);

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
  const hasSuffixSetting = typeof storage.halfSpaceSuffixEnabled === "boolean";
  const hasYaSetting = typeof storage.yayeNakerahEnabled === "boolean";
  if (hasSuffixSetting || hasYaSetting) {
    const suffixEnabled = storage.halfSpaceSuffixEnabled !== false;
    const yaEnabled = storage.yayeNakerahEnabled !== false;
    ruleSettings["fa.vajban.copula-attachment"] = suffixEnabled || yaEnabled;
    ruleSettings["fa.halfspace.indefinite-ya-ambiguous"] = yaEnabled;
    ruleSettings["legacy.halfSpaceSuffixEnabled"] = suffixEnabled;
    ruleSettings["legacy.yayeNakerahEnabled"] = yaEnabled;
  }
  if (storage.officialRulesEnabled === false) {
    for (const ruleId of OFFICIAL_RULE_IDS) ruleSettings[ruleId] = false;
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
  OFFICIAL_RULE_IDS,
  LEGACY_RULE_SETTINGS,
  SPELLING_RULE_SETTINGS,
  UNMAPPED_LEGACY_SETTINGS,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
};
