"use strict";

const bookSpellings = require("../../data/book-approved-spellings.json");

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۷۵–۸۳، فهرست واژه‌های عامّ دو یا چنداملایی",
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";

function escapeRegExp(value) {
  return value.replace(/[.*+?^{}()|[\]\\]/g, "\\$&");
}

function formsKey(entry) {
  return [...entry.forms].sort().join("\\u0000");
}

const generalFrequency = new Map();
for (const entry of bookSpellings.general) {
  const key = formsKey(entry);
  generalFrequency.set(key, (generalFrequency.get(key) || 0) + 1);
}
const properNameKeys = new Set(bookSpellings.proper_names.map(formsKey));
const properNameForms = new Set(bookSpellings.proper_names.flatMap((entry) => entry.forms));

const candidateEntries = Object.freeze(bookSpellings.general
  .filter((entry) =>
    entry.preferred.length === 1 &&
    !entry.note &&
    generalFrequency.get(formsKey(entry)) === 1 &&
    !properNameKeys.has(formsKey(entry)) &&
    entry.forms.every((form) => !properNameForms.has(form))
  )
  .map((entry) => Object.freeze({
    forms: Object.freeze([...entry.forms]),
    preferred: entry.preferred[0]
  })));

const variantFrequency = new Map();
for (const entry of candidateEntries) {
  for (const form of entry.forms) {
    variantFrequency.set(form, (variantFrequency.get(form) || 0) + 1);
  }
}
const safeEntries = Object.freeze(candidateEntries.filter((entry) =>
  entry.forms.every((form) => variantFrequency.get(form) === 1)
));

function analyzeBookApprovedSpellings() {
  // The appendix lists permitted spellings and identifies a preferred form;
  // preference alone is not a mandatory orthographic error.
  return [];
}

const bookApprovedSpellingsRule = Object.freeze({
  id: "fa.spellings.book-approved-general",
  category: "orthography",
  defaultEnabled: false,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze: analyzeBookApprovedSpellings
});

module.exports = {
  bookApprovedSpellingsRule,
  analyzeBookApprovedSpellings,
  safeEntries,
  candidateEntries
};
