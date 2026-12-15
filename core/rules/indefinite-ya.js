"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۶، جدول «یای نکره و مصدری و نسبت»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const PRONUNCIATION_SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)؛ همراه با دادهٔ تلفظ Tihu",
  publisher: "فرهنگستان زبان و ادب فارسی؛ Tihu NLP",
  locator: "ص ۴۶؛ تعیین ملفوظ یا غیرملفوظ بودن هاء پایانی با دادهٔ آوایی",
  url: SOURCE.url,
  pronunciationSource: {
    title: "Tihu Persia Dictionary",
    publisher: "Tihu NLP",
    license: "GPL-3.0-or-later",
    url: "https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict"
  }
});

const PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+ه) +ای(?=$|[^\p{L}\p{M}\p{N}_])/gu;

function getEntries(stem, context) {
  const lexicon = context && context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return [];
  return lexicon.lookup(stem);
}

function getFinalHeClass(stem, context) {
  const known = getEntries(stem, context)
    .map((entry) => entry.features && entry.features.finalHe)
    .filter((value) =>
      value === "silent" || value === "pronounced" || value === "ambiguous"
    );
  const distinct = new Set(known);
  return distinct.size === 1 ? known[0] : null;
}

function sourceFor(stem, context) {
  return getEntries(stem, context).some((entry) =>
    entry.sourceId === "tihu-persian-pronunciation-dictionary"
  ) ? PRONUNCIATION_SOURCE : SOURCE;
}

const indefiniteYaAfterHehRule = Object.freeze({
  id: "fa.halfspace.indefinite-ya-after-heh",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText, context = {}) {
    const diagnostics = [];
    PATTERN.lastIndex = 0;

    for (const match of inputText.matchAll(PATTERN)) {
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const stem = match[2].replace(/\u200c+$/u, "");
      const finalHe = getFinalHeClass(stem, context);
      if (finalHe !== "silent" && finalHe !== "pronounced") continue;

      const replacement = finalHe === "silent"
        ? stem + "\u200cای"
        : stem + "ی";
      const original = inputText.slice(start, end);
      if (original === replacement) continue;

      diagnostics.push({
        start,
        end,
        text: original,
        message: finalHe === "silent"
          ? "پس از «ه» غیرملفوظ، یای نکره با نشانهٔ همزه نوشته می‌شود."
          : "پس از «ه» ملفوظ، یای نکره بدون نشانهٔ همزه می‌آید.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" },
        source: sourceFor(stem, context)
      });
    }

    return diagnostics;
  }
});

const indefiniteYaAmbiguousRule = Object.freeze({
  id: "fa.halfspace.indefinite-ya-ambiguous",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: PRONUNCIATION_SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze(inputText, context = {}) {
    const diagnostics = [];
    PATTERN.lastIndex = 0;

    for (const match of inputText.matchAll(PATTERN)) {
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const stem = match[2].replace(/\u200c+$/u, "");
      if (getFinalHeClass(stem, context) !== "ambiguous") continue;

      diagnostics.push({
        start,
        end,
        text: inputText.slice(start, end),
        severity: "suggestion",
        message: "تلفظ‌های ثبت‌شده دربارهٔ ملفوظ یا غیرملفوظ بودن هاء پایانی یکسان نیستند؛ اصلاح خودکار انجام نمی‌شود.",
        replacements: [stem + "\u200cای", stem + "ی"],
        autoFix: null,
        source: PRONUNCIATION_SOURCE
      });
    }

    return diagnostics;
  }
});

const indefiniteYaRules = Object.freeze([
  indefiniteYaAfterHehRule,
  indefiniteYaAmbiguousRule
]);

module.exports = {
  indefiniteYaAfterHehRule,
  indefiniteYaAmbiguousRule,
  indefiniteYaRules,
  getFinalHeClass
};
