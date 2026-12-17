"use strict";

const { joinWithSuffix } = require("../persian-joining.js");

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۸، بند ۱۳: صفت‌های مرکب و نمونه‌های دارای «کننده» و «دهنده»"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const DEFAULT_SUFFIXES = Object.freeze(["کننده", "دهنده"]);
const LEXICALIZED_WORDS = new Set(["منتها", "منها", "منهای", "انتها", "اشتها", "تنها", "تنهایی", "رها", "بها", "گرانبها", "خونبها", "کمبها", "پربها"]);\nconst LEXICALIZED_WORDS = new Set(["منتها", "منها", "منهای", "انتها", "اشتها", "تنها", "تنهایی", "رها", "بها", "گرانبها", "خونبها", "کمبها", "پربها"]);

function normalizeSuffixes(value) {
  const source = Array.isArray(value) ? value : DEFAULT_SUFFIXES;
  const normalized = source
    .filter((suffix) => typeof suffix === "string")
    .map((suffix) => suffix.normalize("NFC").trim().replace(/^[\s\u200c]+|[\s\u200c]+$/gu, ""))
    .filter((suffix) => /^(?:\p{L}\p{M}*)+$/u.test(suffix));
  return [...new Set(normalized)].sort((a, b) => b.length - a.length);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function createSuffixPattern(suffixes) {
  if (!suffixes.length) return null;
  const alternatives = suffixes.map(escapeRegExp).join("|");
  return new RegExp(BOUNDARY + "([\\p{L}\\p{M}]+(?:\\u200c[\\p{L}\\p{M}]+)*)([ \\u200c]*)(" + alternatives + ")" + END, "gu");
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
    const completeWord = (stem + match[4]).normalize("NFC");
    if (LEXICALIZED_WORDS.has(completeWord)) continue;

    const start = match.index + match[1].length;
    const end = start + match[0].length - match[1].length;
    const text = inputText.slice(start, end);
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
