"use strict";

const bookSpellings = require("../../data/book-approved-spellings.json");

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۷۵–۸۳، فهرست واژه‌های عامّ دو یا چنداملایی",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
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

function analyzeBookApprovedSpellings(inputText) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];

  for (const entry of safeEntries) {
    for (const variant of entry.forms) {
      if (variant === entry.preferred) continue;
      const pattern = new RegExp(BOUNDARY + "(" + escapeRegExp(variant) + ")" + END, "gu");
      for (const match of inputText.matchAll(pattern)) {
        const start = match.index + match[1].length;
        const end = start + match[2].length;
        diagnostics.push({
          start,
          end,
          text: match[2],
          message: "در جدول واژه‌های عمومیِ چنداملاییِ کتاب، صورت «" + entry.preferred + "» مرجّح است؛ این پیشنهاد خودکار اعمال نمی‌شود.",
          replacements: [entry.preferred],
          severity: "suggestion",
          autoFix: null,
          source: SOURCE
        });
      }
    }
  }

  const accepted = [];
  for (const item of diagnostics.sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (accepted.some((previous) =>
      Math.max(previous.start, item.start) < Math.min(previous.end, item.end)
    )) continue;
    accepted.push(item);
  }
  return accepted;
}

const bookApprovedSpellingsRule = Object.freeze({
  id: "fa.spellings.book-approved-general",
  category: "orthography",
  defaultEnabled: true,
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
