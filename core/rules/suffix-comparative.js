"use strict";

const GUIDE_SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۰، قاعدهٔ پسوندهای «تر» و «ترین»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const WORD = "[\\p{L}\\p{M}\\u200c]+";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";
const SUFFIX = "(ترین|تر)";
const SPACED_PATTERN = new RegExp(BOUNDARY + "(" + WORD + ") +(" + SUFFIX + ")" + END, "gu");
const HALF_SPACED_PATTERN = new RegExp(BOUNDARY + "(" + WORD + ")\\u200c(" + SUFFIX + ")" + END, "gu");
const ATTACHED_SUPERLATIVE_PATTERN = new RegExp(BOUNDARY + "(" + WORD + ")(ترین)" + END, "gu");
const NON_JOINING = new Set(["ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و"]);
// Exact lexical guard: this is a proper name, not the superlative suffix «ترین».
const LEXICALIZED_SUPERLATIVE_GUARDS = new Set(["نسترین"]);

function getLexicon(context) {
  const lexicon = context && context.lexicon;
  if (lexicon === undefined || lexicon === null) return null;
  if (typeof lexicon.lookup !== "function" || typeof lexicon.hasFeature !== "function") {
    throw new TypeError("context.lexicon must provide lookup(form) and hasFeature(form, featureName, expectedValue)");
  }
  return lexicon;
}

function findFeatureEntry(form, featureName, context) {
  const lexicon = getLexicon(context);
  if (!lexicon) return null;
  return lexicon.lookup(form).find((entry) =>
    Object.prototype.hasOwnProperty.call(entry.features, featureName)
  ) || null;
}

function formatComparative(stem, suffix) {
  const cleanStem = stem.replace(/\u200c+$/u, "");
  const last = [...cleanStem].pop() || "";
  return cleanStem + (NON_JOINING.has(last) ? "" : "\u200c") + suffix;
}

function makeDiagnostic(inputText, match, replacement, source, message) {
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
    source
  };
}

function collectMatches(inputText, pattern) {
  pattern.lastIndex = 0;
  return [...inputText.matchAll(pattern)];
}

function analyzeStandardForms(inputText, context = {}) {
  const lexicon = getLexicon(context);
  if (!lexicon) return [];
  const diagnostics = [];

  for (const pattern of [SPACED_PATTERN, HALF_SPACED_PATTERN]) {
    for (const match of collectMatches(inputText, pattern)) {
      const stem = match[2].replace(/\u200c+$/u, "");
      const suffix = match[3];
      if (suffix === "تر" && lexicon.hasFeature(stem, "comparativeAmbiguous", true)) continue;

      const featureName = suffix === "تر" ? "comparativeReplacement" : "superlativeReplacement";
      const exceptionEntry = findFeatureEntry(stem, featureName, context);
      const replacement = exceptionEntry
        ? exceptionEntry.features[featureName]
        : formatComparative(stem, suffix);
      const source = GUIDE_SOURCE;
      const report = makeDiagnostic(
        inputText,
        match,
        replacement,
        source,
        exceptionEntry
          ? "این صورت از استثناهای صریح دستور خط است."
          : "پسوند تفضیلی/عالی با نیم‌فاصله از پایهٔ واژه جدا می‌شود."
      );
      if (report) diagnostics.push(report);
    }
  }

  for (const match of collectMatches(inputText, ATTACHED_SUPERLATIVE_PATTERN)) {
    if (match[2].endsWith("\u200c")) continue;
    const stem = match[2].replace(/\u200c+$/u, "");
    const whole = stem + match[3];
    if (LEXICALIZED_SUPERLATIVE_GUARDS.has(whole)) continue;
    const replacement = formatComparative(stem, match[3]);
    const report = makeDiagnostic(
      inputText,
      match,
      replacement,
      GUIDE_SOURCE,
      "پسوند عالی «ترین» باید با نیم‌فاصله از پایهٔ واژه جدا شود."
    );
    if (report) diagnostics.push(report);
  }

  return diagnostics;
}

const suffixComparativeRule = Object.freeze({
  id: "fa.halfspace.suffix-comparative",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: GUIDE_SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeStandardForms
});

const ambiguousComparativeRule = Object.freeze({
  id: "fa.halfspace.suffix-comparative-ambiguous",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: GUIDE_SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze(inputText, context = {}) {
    const lexicon = getLexicon(context);
    if (!lexicon) return [];
    const diagnostics = [];
    for (const match of collectMatches(inputText, SPACED_PATTERN)) {
      const stem = match[2].replace(/\u200c+$/u, "");
      if (match[3] !== "تر" || !lexicon.hasFeature(stem, "comparativeAmbiguous", true)) continue;
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      diagnostics.push({
        start,
        end,
        text: inputText.slice(start, end),
        message: "این صورت می‌تواند با واژهٔ مستقل «کلانتر» اشتباه شود؛ اگر صفت تفضیلی مقصود است، نیم‌فاصله بگذارید.",
        replacements: [formatComparative(stem, match[3])],
        autoFix: null,
        source: GUIDE_SOURCE
      });
    }
    return diagnostics;
  }
});

const suffixComparativeRules = Object.freeze([
  suffixComparativeRule,
  ambiguousComparativeRule
]);

module.exports = {
  suffixComparativeRules,
  suffixComparativeRule,
  ambiguousComparativeRule,
  formatComparative
};
