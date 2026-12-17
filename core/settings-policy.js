"use strict";

/*
 * Official orthography rules are always enabled.
 * Old per-rule settings are intentionally ignored so upgrades cannot leave
 * rules disabled from preferences that no longer exist in the UI.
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
  "fa.suffix.giy-lexicalized",
  "fa.compounds.explicit-examples",
  "fa.compounds.page68-explicit-forms",
  "fa.compounds.pages69-70-explicit-forms",
  "fa.compounds.prepositions-conjunctions",
  "fa.numbers.explicit-examples",
  "fa.orthography.double-waw-explicit-examples"
]);

const SPELLING_RULE_SETTINGS = Object.freeze({
  preferredWordsEnabled: Object.freeze(["fa.spellings.culture-dictionary"])
});

const LEGACY_RULE_SETTINGS = Object.freeze({});
const UNMAPPED_LEGACY_SETTINGS = Object.freeze([]);

function mapLegacyRuleSettings(storage = {}) {
  if (!storage || typeof storage !== "object" || Array.isArray(storage)) {
    throw new TypeError("storage settings must be an object");
  }
  const ruleSettings = {};
  if (typeof storage.preferredWordsEnabled === "boolean") {
    ruleSettings["fa.spellings.culture-dictionary"] = storage.preferredWordsEnabled;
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
