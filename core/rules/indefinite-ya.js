"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۶، جدول «یای نکره و مصدری و نسبت»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+ه) +ای(?=$|[^\p{L}\p{M}\p{N}_])/gu;

function getFinalHeClass(stem, context) {
  const lexicon = context && context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return null;

  const entries = lexicon.lookup(stem);
  const known = entries
    .map((entry) => entry.features && entry.features.finalHe)
    .filter((value) => value === "silent" || value === "pronounced");
  const distinct = new Set(known);
  return distinct.size === 1 ? known[0] : null;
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
      if (!finalHe) continue;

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
        source: SOURCE
      });
    }

    return diagnostics;
  }
});

module.exports = {
  indefiniteYaAfterHehRule,
  getFinalHeClass
};
