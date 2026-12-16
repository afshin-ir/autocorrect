"use strict";

const cultureData = require("../../data/culture-spellings.json");

const SOURCE = Object.freeze({
  title: "فرهنگ املایی خط فارسی",
  locator: "بانک واژگان فرهنگ املایی؛ پیشنهادهای این قاعده نیازمند بازبینی کاربرند."
});

function normalizeCultureKey(value) {
  return value.normalize("NFC")
    .replace(/[\\u064b-\\u0652]/gu, "")
    .replace(/[\\s\\u200c]+/gu, "");
}

const BASE_WORDS = Object.freeze(cultureData.words.filter((word) =>
  typeof word === "string" && word.length > 0
));
const MAX_WORD_LENGTH = BASE_WORDS.reduce((max, word) => Math.max(max, word.length), 0);
const BOUNDARY_BEFORE = /[\\p{L}\\p{M}\\p{N}_\\u200c]/u;
const ALLOWED = /[\\p{L}\\p{M}\\p{N}_\\u200c ]/u;
const LETTER_OR_MARK_OR_NUMBER = /[\\p{L}\\p{M}\\p{N}_\\u200c]/u;

function buildCultureIndex(context = {}) {
  const settings = context.cultureSpellings && typeof context.cultureSpellings === "object"
    ? context.cultureSpellings
    : {};
  const overrides = settings.overrides && typeof settings.overrides === "object"
    ? settings.overrides
    : {};
  const disabled = new Set(Array.isArray(settings.disabled) ? settings.disabled : []);
  const replacements = new Map();

  for (const word of BASE_WORDS) {
    if (disabled.has(word)) continue;
    const custom = overrides[word];
    const replacement = typeof custom === "string" && custom.trim() ? custom.trim() : word;
    const key = normalizeCultureKey(word);
    if (!key) continue;
    if (!replacements.has(key)) replacements.set(key, new Set());
    replacements.get(key).add(replacement);
  }

  const index = new Map();
  for (const [key, values] of replacements) {
    if (values.size === 1) index.set(key, values.values().next().value);
  }
  return index;
}

function analyzeCultureSpellings(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];
  const index = buildCultureIndex(context);
  if (!index.size) return [];
  const diagnostics = [];
  const maxSpan = Math.max(2, MAX_WORD_LENGTH * 2 + 2);

  for (let start = 0; start < inputText.length; start++) {
    if (start > 0 && BOUNDARY_BEFORE.test(inputText[start - 1])) continue;
    if (!ALLOWED.test(inputText[start])) continue;

    const limit = Math.min(inputText.length, start + maxSpan);
    let best = null;
    for (let end = start + 1; end <= limit; end++) {
      const current = inputText[end - 1];
      if (!ALLOWED.test(current)) break;
      if (end < inputText.length && LETTER_OR_MARK_OR_NUMBER.test(inputText[end])) continue;

      const typed = inputText.slice(start, end);
      const key = normalizeCultureKey(typed);
      const replacement = index.get(key);
      if (replacement && typed !== replacement) best = { end, typed, replacement };
    }

    if (!best) continue;
    diagnostics.push({
      start,
      end: best.end,
      text: best.typed,
      message: "صورت «" + best.replacement + "» در فرهنگ املایی ثبت شده است؛ این پیشنهاد خودکار اعمال نمی‌شود.",
      replacements: [best.replacement],
      severity: "suggestion",
      autoFix: null,
      source: SOURCE
    });
    start = best.end - 1;
  }
  return diagnostics;
}

const cultureSpellingsRule = Object.freeze({
  id: "fa.spellings.culture-dictionary",
  category: "orthography",
  defaultEnabled: false,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze: analyzeCultureSpellings
});

module.exports = {
  cultureSpellingsRule,
  analyzeCultureSpellings,
  buildCultureIndex,
  normalizeCultureKey,
  BASE_WORDS
};
