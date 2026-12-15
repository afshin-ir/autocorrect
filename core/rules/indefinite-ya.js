"use strict";

const GUIDE_SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۶، بخش «یای نکره و مصدری و نسبت»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const PRONUNCIATION_SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)؛ همراه با دادهٔ تلفظ Tihu",
  publisher: "فرهنگستان زبان و ادب فارسی؛ Tihu NLP",
  locator: "ص ۴۶؛ تعیین ملفوظ یا غیرملفوظ بودن هاء پایانی با دادهٔ آوایی",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
  pronunciationSource: {
    title: "Tihu Persia Dictionary",
    publisher: "Tihu NLP",
    license: "GPL-3.0-or-later",
    url: "https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict"
  }
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const WORD = "[\\p{L}\\p{M}\\u200c]+";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";
const SPACED_YA_PATTERN = new RegExp(BOUNDARY + "(" + WORD + ") +ای" + END, "gu");

function getLexicon(context) {
  const lexicon = context && context.lexicon;
  if (lexicon === undefined || lexicon === null) return null;
  if (typeof lexicon.lookup !== "function") {
    throw new TypeError("context.lexicon must provide lookup(form)");
  }
  return lexicon;
}

function collectMatches(inputText) {
  SPACED_YA_PATTERN.lastIndex = 0;
  return [...inputText.matchAll(SPACED_YA_PATTERN)];
}

function findFinalHeEntry(stem, context) {
  const lexicon = getLexicon(context);
  if (!lexicon) return null;
  return lexicon.lookup(stem).find((item) =>
    Object.prototype.hasOwnProperty.call(item.features, "finalHe")
  ) || null;
}

function matchRange(inputText, match) {
  const start = match.index + match[1].length;
  const end = match.index + match[0].length;
  return { start, end, text: inputText.slice(start, end) };
}

function analyzeIndefiniteYa(inputText, context = {}) {
  if (!getLexicon(context)) return [];
  const diagnostics = [];

  for (const match of collectMatches(inputText)) {
    const stem = match[2];
    if (!stem.endsWith("ه")) continue;
    const entry = findFinalHeEntry(stem, context);
    if (!entry) continue;

    const range = matchRange(inputText, match);
    const finalHe = entry.features.finalHe;
    if (finalHe !== "pronounced" && finalHe !== "silent") continue;

    const replacement = finalHe === "pronounced"
      ? stem + "ی"
      : stem + "\\u200cای";
    if (range.text === replacement) continue;

    diagnostics.push({
      ...range,
      message: finalHe === "pronounced"
        ? "هاء پایانی ملفوظ است؛ یای نکره بدون نیم‌فاصله به واژه می‌پیوندد."
        : "هاء پایانی غیرملفوظ است؛ یای نکره با نیم‌فاصله نوشته می‌شود.",
      replacements: [replacement],
      autoFix: { replacement, policy: "safe-only" },
      source: entry.sourceId === "tihu-persian-pronunciation-dictionary"
        ? PRONUNCIATION_SOURCE
        : GUIDE_SOURCE
    });
  }

  return diagnostics;
}

function analyzeAmbiguousIndefiniteYa(inputText, context = {}) {
  if (!getLexicon(context)) return [];
  const diagnostics = [];

  for (const match of collectMatches(inputText)) {
    const stem = match[2];
    if (!stem.endsWith("ه")) continue;
    const entry = findFinalHeEntry(stem, context);
    if (!entry || entry.features.finalHe !== "ambiguous") continue;

    const range = matchRange(inputText, match);
    diagnostics.push({
      ...range,
      severity: "suggestion",
      message: "تلفظ‌های ثبت‌شده برای این واژه دربارهٔ ملفوظ یا غیرملفوظ بودن هاء پایانی یکسان نیستند؛ اصلاح خودکار انجام نمی‌شود.",
      replacements: [stem + "\\u200cای", stem + "ی"],
      autoFix: null,
      source: PRONUNCIATION_SOURCE
    });
  }

  return diagnostics;
}

const indefiniteYaRule = Object.freeze({
  id: "fa.halfspace.indefinite-ya",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: GUIDE_SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeIndefiniteYa
});

const ambiguousIndefiniteYaRule = Object.freeze({
  id: "fa.halfspace.indefinite-ya-ambiguous",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: PRONUNCIATION_SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze: analyzeAmbiguousIndefiniteYa
});

const indefiniteYaRules = Object.freeze([
  indefiniteYaRule,
  ambiguousIndefiniteYaRule
]);

module.exports = {
  indefiniteYaRules,
  indefiniteYaRule,
  ambiguousIndefiniteYaRule,
  GUIDE_SOURCE,
  PRONUNCIATION_SOURCE
};
