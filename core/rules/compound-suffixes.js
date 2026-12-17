"use strict";

const { knownWords } = require("../data/known-words.js");
const { joinWithSuffix } = require("../persian-joining.js");

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۸، بند ۱۳: صفت‌های مرکب و نمونه‌های دارای «کننده» و «دهنده»"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const REVIEW_ONLY_FORMS = new Set(["اخلال کننده", "یاری دهنده"]);
const SUFFIX_PATTERN = new RegExp(
  BOUNDARY + "([\\p{L}\\p{M}]+)([ \\u200c]*)(کننده|دهنده)" + END,
  "gu"
);

function analyzeProductiveCompoundSuffixes(inputText) {
  if (typeof inputText !== "string" || !inputText) return [];

  const diagnostics = [];
  SUFFIX_PATTERN.lastIndex = 0;

  for (const match of inputText.matchAll(SUFFIX_PATTERN)) {
    const stem = match[2].normalize("NFC");
    if (!knownWords.has(stem)) continue;

    const start = match.index + match[1].length;
    const end = start + match[0].length - match[1].length;
    const text = inputText.slice(start, end);
    if (REVIEW_ONLY_FORMS.has(text)) continue;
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
  analyzeProductiveCompoundSuffixes
};
