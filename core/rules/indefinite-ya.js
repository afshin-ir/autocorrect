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
  locator: "ص ۴۶؛ تشخیص هاء ملفوظ و غیرملفوظ با دادهٔ آوایی",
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

function collectMatches(inputText, pattern) {
  pattern.lastIndex = 0;
  return [...inputText.matchAll(pattern)];
}

function analyzeIndefiniteYa(inputText, context = {}) {
  const lexicon = getLexicon(context);
  if (!lexicon) return [];
  const diagnostics = [];

  for (const match of collectMatches(inputText, SPACED_YA_PATTERN)) {
    const stem = match[2];
    if (!stem.endsWith("ه")) continue;

    const entry = lexicon.lookup(stem).find((item) =>
      Object.prototype.hasOwnProperty.call(item.features, "finalHe")
    );
    if (!entry) continue;

    const start = match.index + match[1].length;
    const end = match.index + match[0].length;
    const text = inputText.slice(start, end);
    const finalHe = entry.features.finalHe;

    if (finalHe === "pronounced") {
      const replacement = stem + "ی";
      if (text === replacement) continue;
      diagnostics.push({
        start,
        end,
        text,
        message: "هاء پایانی ملفوظ است؛ یای نکره بدون نیم‌فاصله به واژه می‌پیوندد.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" },
        source: entry.sourceId === "tihu-persian-pronunciation-dictionary"
          ? PRONUNCIATION_SOURCE
          : GUIDE_SOURCE
      });
    } else if (finalHe === "silent") {
      const replacement = stem + "\u200cای";
      if (text === replacement) continue;
      diagnostics.push({
        start,
        end,
        text,
        message: "هاء پایانی غیرملفوظ است؛ یای نکره با نیم‌فاصله نوشته می‌شود.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" },
        source: entry.sourceId === "tihu-persian-pronunciation-dictionary"
          ? PRONUNCIATION_SOURCE
          : GUIDE_SOURCE
      });
    } else if (finalHe === "ambiguous") {
      diagnostics.push({
        start,
        end,
        text,
        severity: "suggestion",
        message: "تلفظ‌های ثبت‌شده برای این واژه دربارهٔ ملفوظ یا غیرملفوظ بودن هاء پایانی یکسان نیستند؛ اصلاح خودکار انجام نمی‌شود.",
        replacements: [stem + "\u200cای", stem + "ی"],
        autoFix: null,
        source: PRONUNCIATION_SOURCE
      });
    }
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

module.exports = {
  indefiniteYaRule,
  GUIDE_SOURCE,
  PRONUNCIATION_SOURCE
};
