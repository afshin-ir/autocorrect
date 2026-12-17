"use strict";

/*
 * Adapted from Vajban 1.24.0:
 * packages/textlint-rule-preset-farhangestan/src/rules/final-he.ts
 * Upstream commit: 9c40ace8a4a21fbabf018c7bb49790b491c9ccba
 * Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
 * Licensed under PolyForm Noncommercial 1.0.0.
 * See licenses/vajban/LICENSE and THIRD_PARTY_NOTICES.md.
 */

const { finalHeClass, sourceForFinalHe } = require("../final-he.js");

const ZWNJ = "\u200c";
const LETTER = "[\\p{L}\\p{M}]";
const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const SUFFIX_PATTERN = new RegExp(
  BOUNDARY + "(" + LETTER + "+ه)" + ZWNJ + "(ای|ام|اش|ات|ایم|اید)(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);
const GAN_PATTERN = new RegExp(
  BOUNDARY + "(" + LETTER + "+(?:" + ZWNJ + LETTER + "+)*ه)(" + ZWNJ + "| )گان(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);
const EZAFE_MARK_PATTERN = new RegExp(
  BOUNDARY + "(" + LETTER + "+)(?:ۀ|هٔ)(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);
const SPELLED_OUT = /^(?:[-‐–]|\.?\s*(?:آی|اند|ای|ام|کلثوم|آر|اس|تی)(?![\p{L}\p{M}]))/u;

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۵–۴۶، جدول ضمایر ملکی و مفعولی پس از هاء ملفوظ",
  url: null
});
const ACADEMY_SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۶، جمع با «ـان» پس از هاء غیرملفوظ",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const EZAFE_SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۷، کسرۀ اضافه پس از هاء ملفوظ",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});


function report(inputText, start, end, replacement, message, source) {
  const text = inputText.slice(start, end);
  if (text === replacement) return null;
  return {
    start, end, text, message, replacements: [replacement],
    autoFix: { replacement, policy: "safe-only" }, source
  };
}

const finalHeRule = Object.freeze({
  id: "fa.orthography.final-he",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),

  analyze(inputText, context = {}) {
    const diagnostics = [];

    SUFFIX_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(SUFFIX_PATTERN)) {
      const word = match[2];
      const rest = inputText.slice(match.index + match[0].length);
      if (SPELLED_OUT.test(rest)) continue;
      if (finalHeClass(word, context) !== "pronounced") continue;
      const start = match.index + match[1].length;
      const end = start + match[2].length + 1 + match[3].length;
      const replacement = word + match[3].slice(1);
      const source = sourceForFinalHe(word, context, SOURCE) || SOURCE;
      const item = report(
        inputText, start, end, replacement,
        "«ه»ی پایانی ملفوظ است؛ پسوند مانند پس از صامت، بی «ا» و بی نیم‌فاصله به آن می‌چسبد.",
        source
      );
      if (item) diagnostics.push(item);
    }

    EZAFE_MARK_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(EZAFE_MARK_PATTERN)) {
      const word = match[2] + "ه";
      if (finalHeClass(word, context, { allowKnownSilentFallback: true }) !== "pronounced") continue;
      const start = match.index + match[1].length;
      const end = start + match[0].length - match[1].length;
      const replacement = word + "ِ";
      const source = sourceForFinalHe(word, context, EZAFE_SOURCE) || EZAFE_SOURCE;
      const item = report(
        inputText, start, end, replacement,
        "«ه»ی پایانی ملفوظ است و در اضافه کسره می‌گیرد، نه نشانۀ «ۀ».",
        source
      );
      if (item) diagnostics.push(item);
    }

    return diagnostics;
  }
});

module.exports = { finalHeRule };