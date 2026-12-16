"use strict";

const cultureData = require("../../data/culture-spellings.json");

const SOURCE = Object.freeze({
  title: "فرهنگ املایی خط فارسی",
  authors: "علی‌اشرف صادقی و زهرا زندی‌مقدم",
  publicationYear: "۱۳۹۲",
  locator: "بانک استخراج‌شدهٔ فرهنگ املایی؛ ۳۰٬۸۶۷ مدخل؛ پیشنهاد اختیاری و غیرخودکار."
});

function normalizeCultureKey(value) {
  return value.normalize("NFC")
    .replace(/[\u064b-\u0652]/gu, "")
    .replace(/[\s\u200c]+/gu, "");
}

const BASE_WORDS = Object.freeze(cultureData.words.filter((word) =>
  typeof word === "string" && word.length > 0
));
const MAX_WORD_LENGTH = BASE_WORDS.reduce((max, word) => Math.max(max, word.length), 0);
const BOUNDARY_BEFORE = /[\p{L}\p{M}\p{N}_\u200c]/u;
const ALLOWED = /[\p{L}\p{M}\p{N}_\u200c ]/u;
const WORD_TOKEN = /[\p{L}\p{M}\p{N}_\u200c]+/gu;
const indexCache = new WeakMap();
const EMPTY_SETTINGS = Object.freeze({});

function buildCultureIndex(context = {}) {
  const settings = context.cultureSpellings && typeof context.cultureSpellings === "object"
    ? context.cultureSpellings
    : EMPTY_SETTINGS;
  if (indexCache.has(settings)) return indexCache.get(settings);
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
  indexCache.set(settings, index);
  return index;
}

function analyzeCultureSpellings(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];
  const index = buildCultureIndex(context);
  if (!index.size) return [];
  const tokens = [...inputText.matchAll(WORD_TOKEN)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    text: match[0]
  }));
  const diagnostics = [];
  const maxTokens = Math.max(1, MAX_WORD_LENGTH);

  for (let i = 0; i < tokens.length; i++) {
    let best = null;
    let combined = tokens[i].text;
    for (let j = i; j < tokens.length && j < i + maxTokens; j++) {
      if (j > i) {
        const separator = inputText.slice(tokens[j - 1].end, tokens[j].start);
        if (!/^[\s\u200c]*$/u.test(separator)) break;
        combined += separator + tokens[j].text;
      }
      const replacement = index.get(normalizeCultureKey(combined));
      if (replacement && combined !== replacement) {
        best = { end: tokens[j].end, text: combined, replacement, lastToken: j };
      }
      if (combined.length > MAX_WORD_LENGTH * 2 + 2) break;
    }
    if (!best) continue;
    diagnostics.push({
      start: tokens[i].start,
      end: best.end,
      text: best.text,
      message: "صورت «" + best.replacement + "» در فرهنگ املایی ثبت شده است؛ این پیشنهاد خودکار اعمال نمی‌شود.",
      replacements: [best.replacement],
      severity: "suggestion",
      autoFix: null,
      source: SOURCE
    });
    i = best.lastToken;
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
