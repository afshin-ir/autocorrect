"use strict";

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۷، یادداشت پایانی بخش «یای نکره و مصدری و نسبت»"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";

function escapeRegExp(value) {
  return value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
}

function getLexicon(context) {
  const lexicon = context && context.lexicon;
  if (lexicon === undefined || lexicon === null) return null;
  if (typeof lexicon.list !== "function") {
    throw new TypeError("context.lexicon must provide list()");
  }
  return lexicon;
}

function analyzeSuffixGiy(inputText, context = {}) {
  const lexicon = getLexicon(context);
  if (!lexicon) return [];
  const entries = lexicon.list().filter((entry) =>
    Object.prototype.hasOwnProperty.call(entry.features, "suffixGiyReplacement")
  );
  const diagnostics = [];

  for (const entry of entries) {
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.form) + END, "gu");
    pattern.lastIndex = 0;
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const text = inputText.slice(start, end);
      const replacement = entry.features.suffixGiyReplacement;
      if (text === replacement) continue;
      diagnostics.push({
        start,
        end,
        text,
        message: "در این ساخت، «گی» با حذف «ه» به پایهٔ واژه می‌پیوندد.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" },
        source: SOURCE
      });
    }
  }

  return diagnostics;
}

const suffixGiyRule = Object.freeze({
  id: "fa.suffix.giy-lexicalized",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeSuffixGiy
});

module.exports = {
  suffixGiyRule
};
