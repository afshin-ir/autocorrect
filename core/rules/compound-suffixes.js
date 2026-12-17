"use strict";

const { joinWithSuffix } = require("../persian-joining.js");

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۸، بند ۱۳: صفت‌های مرکب و نمونه‌های دارای «کننده» و «دهنده»"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const REVIEW_ONLY_STEMS = new Set(["اخلال", "یاری"]);
const DEFAULT_SUFFIXES = Object.freeze(["کننده", "دهنده"]);

function normalizeSuffixes(value) {
  const source = Array.isArray(value) ? value : DEFAULT_SUFFIXES;
  return [...new Set(source
    .filter((suffix) => typeof suffix === "string")
    .map((suffix) => suffix.normalize("NFC").trim().replace(/^[\\s\\u200c]+|[\\s\\u200c]+$/gu, ""))
    .filter((suffix) => suffix && /[\\p{L}]/u.test(suffix) && !/[\\s\\u200c]/u.test(suffix)))]
    .sort((a, b) => b.length - a.length);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\\]\\\\]/gu, "\\\\const REVIEW_ONLY_STEMS = new Set(["اخلال", "یاری"]);
const SUFFIX_PATTERN = new RegExp(
  BOUNDARY + "([\\p{L}\\p{M}]+)([ \\u200c]*)(کننده|دهنده)" + END,
  "gu"
);");
}

function createSuffixPattern(suffixes) {
  if (!suffixes.length) return null;
  const alternatives = suffixes.map(escapeRegExp).join("|");
  return new RegExp(BOUNDARY + "([\\p{L}\\p{M}]+)([ \\u200c]*)(" + alternatives + ")" + END, "gu");
}

function analyzeProductiveCompoundSuffixes(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];

  const suffixes = normalizeSuffixes(context.compoundSuffixes);
  const pattern = createSuffixPattern(suffixes);
  if (!pattern) return [];
  const diagnostics = [];
  pattern.lastIndex = 0;

  for (const match of inputText.matchAll(pattern)) {
    const stem = match[2].normalize("NFC");

    const start = match.index + match[1].length;
    const end = start + match[0].length - match[1].length;
    const text = inputText.slice(start, end);
    if (REVIEW_ONLY_STEMS.has(stem)) continue;
    const replacement = joinWithSuffix(stem, match[4]);
    if (text === replacement) continue;

    diagnostics.push({
      start,
      end,
      text,
      message: "در این ترکیب، شکل پایانی جزء نخست تعیین می‌کند که جزء دوم با نیم‌فاصله بیاید یا مستقیم به آن بپیوندد.",
      replacements: [replacement],
      severity: "error",
      autoFix: { replacement, policy: "safe-only" },
      source: SOURCE
    });
  }

  return diagnostics;
}

const compoundSuffixesRule = Object.freeze({
  id: "fa.compounds.productive-suffixes",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeProductiveCompoundSuffixes
});

module.exports = {
  compoundSuffixesRule,
  analyzeProductiveCompoundSuffixes,
  DEFAULT_SUFFIXES,
  normalizeSuffixes
};
