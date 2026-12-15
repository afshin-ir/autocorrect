"use strict";

/*
 * Deterministic, explicitly-marked part adapted from Vajban 1.24.0:
 * packages/textlint-rule-preset-farhangestan/src/rules/ezafe-he.ts
 * Upstream commit: 9c40ace8a4a21fbabf018c7bb49790b491c9ccba
 * Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
 * Licensed under PolyForm Noncommercial 1.0.0.
 * See licenses/vajban/LICENSE and THIRD_PARTY_NOTICES.md.
 *
 * The statistical missing-ezafe model is intentionally not ported here:
 * it requires a separately audited corpus/model and calibrated confidence.
 */

const { finalHeClass, sourceForFinalHe } = require("../final-he.js");

const ZWNJ = "\u200c";
const LETTER = "[\\p{L}\\p{M}]";
const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const EXPLICIT_MARK = new RegExp(
  BOUNDARY + "(" + LETTER + "+)(?:ۀ|ه(?:ٔ|[ \\u00a0" + ZWNJ + "]*ء|ِ))(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);
const SPACED_YEH = new RegExp(
  BOUNDARY + "(" + LETTER + "+ه)" + ZWNJ + "ی(?:ِ)?(?= +[\\p{L}\\p{M}])",
  "gu"
);
const SPACED_YEH_FULL = new RegExp(
  BOUNDARY + "(" + LETTER + "+ه) ی(?:ِ)?(?= +[\\p{L}\\p{M}])",
  "gu"
);

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۷، کسرۀ اضافه پس از هاء غیرملفوظ",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

function makeReport(inputText, start, end, replacement, message, source) {
  const text = inputText.slice(start, end);
  if (text === replacement) return null;
  return {
    start, end, text, message, replacements: [replacement],
    autoFix: { replacement, policy: "safe-only" }, source
  };
}

const ezafeHeRule = Object.freeze({
  id: "fa.orthography.ezafe-he",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),

  analyze(inputText, context = {}) {
    const diagnostics = [];

    EXPLICIT_MARK.lastIndex = 0;
    for (const match of inputText.matchAll(EXPLICIT_MARK)) {
      const word = match[2] + "ه";
      if (finalHeClass(word, context, { allowKnownSilentFallback: true }) !== "silent") continue;
      const start = match.index + match[1].length;
      const end = start + match[0].length - match[1].length;
      const replacement = match[2] + "ۀ";
      const source = sourceForFinalHe(word, context, SOURCE) || SOURCE;
      const item = makeReport(
        inputText, start, end, replacement,
        "پس از «ه»ی غیرملفوظ، نشانۀ اضافه به صورت «ۀ» نوشته می‌شود.",
        source
      );
      if (item) diagnostics.push(item);
    }

    for (const pattern of [SPACED_YEH, SPACED_YEH_FULL]) {
      pattern.lastIndex = 0;
      for (const match of inputText.matchAll(pattern)) {
        const word = match[2];
        if (finalHeClass(word, context, { allowKnownSilentFallback: true }) !== "silent") continue;
        const start = match.index + match[1].length;
        const end = start + match[0].length - match[1].length;
        const replacement = word.slice(0, -1) + "ۀ";
        const item = makeReport(
          inputText, start, end, replacement,
          "یای اضافه پس از «ه»ی غیرملفوظ به نشانۀ «ۀ» تبدیل می‌شود.",
          sourceForFinalHe(word, context, SOURCE) || SOURCE
        );
        if (item) diagnostics.push(item);
      }
    }

    return diagnostics;
  }
});

module.exports = { ezafeHeRule };
