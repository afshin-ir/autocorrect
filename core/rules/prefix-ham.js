"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۰، بخش پیشوند «هم»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const WORD = "[\\p{L}\\p{M}\\u200c]+";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const SPACED_PATTERN = new RegExp(BOUNDARY + "هم +(" + WORD + ")" + END, "gu");
const HALF_SPACED_PATTERN = new RegExp(BOUNDARY + "هم\\u200c(" + WORD + ")" + END, "gu");
const ATTACHED_PATTERN = new RegExp(BOUNDARY + "هم(" + WORD + ")" + END, "gu");

function getLexicon(context) {
  const lexicon = context && context.lexicon;
  if (lexicon === undefined || lexicon === null) return null;
  if (typeof lexicon.hasFeature !== "function") {
    throw new TypeError("context.lexicon must provide hasFeature(form, featureName, expectedValue)");
  }
  return lexicon;
}

function hasFeature(stem, feature, context) {
  const lexicon = getLexicon(context);
  return Boolean(lexicon && lexicon.hasFeature(stem, feature, true));
}

function lexicalizedReplacement(stem, context) {
  const lexicon = getLexicon(context);
  if (!lexicon) return null;
  if (typeof lexicon.lookup === "function") {
    const entry = lexicon.lookup(stem).find((item) =>
      Object.prototype.hasOwnProperty.call(item.features, "hamLexicalizedReplacement")
    );
    if (entry) return entry.features.hamLexicalizedReplacement;
  }
  return lexicon.hasFeature("هم" + stem, "hamLexicalized", true) ? "هم" + stem : null;
}

function collectMatches(inputText, pattern) {
  pattern.lastIndex = 0;
  return [...inputText.matchAll(pattern)];
}

function makeDiagnostic(inputText, match, replacement, message) {
  const start = match.index + match[1].length;
  const end = match.index + match[0].length;
  const text = inputText.slice(start, end);
  if (text === replacement) return null;
  return {
    start,
    end,
    text,
    message,
    replacements: [replacement],
    autoFix: { replacement, policy: "safe-only" },
    source: SOURCE
  };
}

const prefixHamRule = Object.freeze({
  id: "fa.halfspace.prefix-ham",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText, context = {}) {
    if (!getLexicon(context)) return [];
    const diagnostics = [];

    for (const match of collectMatches(inputText, HALF_SPACED_PATTERN)) {
      const stem = match[2];
      const replacement = lexicalizedReplacement(stem, context);
      if (!replacement) continue;
      const report = makeDiagnostic(
        inputText,
        match,
        replacement,
        "این واژه به‌صورت پیوسته نوشته می‌شود."
      );
      if (report) diagnostics.push(report);
    }

    for (const match of collectMatches(inputText, ATTACHED_PATTERN)) {
      const stem = match[2];
      if (!hasFeature(stem, "hamPrefixRequired", context)) continue;
      const report = makeDiagnostic(
        inputText,
        match,
        "هم‌" + stem,
        "پیشوند «هم» در این ترکیب با نیم‌فاصله نوشته می‌شود."
      );
      if (report) diagnostics.push(report);
    }

    return diagnostics;
  }
});

const ambiguousSpacedHamRule = Object.freeze({
  id: "fa.halfspace.prefix-ham-ambiguous",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze(inputText, context = {}) {
    if (!getLexicon(context)) return [];
    const diagnostics = [];
    for (const match of collectMatches(inputText, SPACED_PATTERN)) {
      const stem = match[2];
      const replacement = hasFeature(stem, "hamPrefixRequired", context)
        ? "هم‌" + stem
        : lexicalizedReplacement(stem, context);
      if (!replacement) continue;
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      diagnostics.push({
        start,
        end,
        text: inputText.slice(start, end),
        message: "نقش «هم» روشن نیست؛ ممکن است پیشوندِ یک واژه باشد یا به‌صورت مستقل و تأکیدی به کار رفته باشد.",
        replacements: [replacement],
        autoFix: null,
        source: SOURCE
      });
    }
    return diagnostics;
  }
});

const prefixHamRules = Object.freeze([prefixHamRule, ambiguousSpacedHamRule]);

module.exports = {
  prefixHamRules,
  prefixHamRule,
  ambiguousSpacedHamRule
};
