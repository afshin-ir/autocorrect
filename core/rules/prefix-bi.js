"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۳۸–۳۹، بخش فاصله‌گذاری «بی»",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const LEGACY_SOURCE = Object.freeze({
  title: "رفتار پیشین افزونهٔ دستورخط",
  locator: "content.js، فهرست biPrefixWords"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const WORD = "[\\p{L}\\p{M}\\u200c]+";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";
const SPACED_PATTERN = new RegExp(BOUNDARY + "بی +(" + WORD + ")" + END, "gu");
const HALF_SPACED_PATTERN = new RegExp(BOUNDARY + "بی\\u200c(" + WORD + ")" + END, "gu");
const ATTACHED_PATTERN = new RegExp(BOUNDARY + "بی(" + WORD + ")" + END, "gu");
const CHON_PATTERN = new RegExp(
  BOUNDARY + "بی(?: +|\\u200c)?چون(?: +|\\u200c)?و(?: +|\\u200c)?چرا" + END,
  "gu"
);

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

function sourceFor(stem, context) {
  const lexicon = getLexicon(context);
  if (lexicon && typeof lexicon.lookup === "function" &&
      lexicon.lookup(stem).some((entry) => entry.sourceId === "legacy-project-rule")) {
    return LEGACY_SOURCE;
  }
  return SOURCE;
}

function isPartOfLexicalizedGiyPhrase(inputText, match, context) {
  const lexicon = getLexicon(context);
  if (!lexicon || typeof lexicon.list !== "function") return false;
  const start = match.index + match[1].length;
  return lexicon.list().some((entry) => {
    if (!Object.prototype.hasOwnProperty.call(entry.features, "suffixGiyReplacement")) return false;
    if (!inputText.startsWith(entry.form, start)) return false;
    const end = start + entry.form.length;
    const next = inputText[end];
    return next === undefined || !/[\\p{L}\\p{M}\\p{N}_]/u.test(next);
  });
}

function makeDiagnostic(inputText, match, replacement, source = SOURCE, message) {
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

function overlaps(range, other) {
  return range.start < other.end && other.start < range.end;
}

const prefixBiRule = Object.freeze({
  id: "fa.halfspace.prefix-bi",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText, context = {}) {
    const diagnostics = [];
    const occupied = [];

    function add(match, replacement, source, message) {
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const range = { start, end };
      if (occupied.some((item) => overlaps(range, item))) return;
      const report = makeDiagnostic(inputText, match, replacement, source, message);
      if (!report) return;
      diagnostics.push(report);
      occupied.push(range);
    }

    for (const match of collectMatches(inputText, CHON_PATTERN)) {
      add(match, "بی‌چون‌وچرا", SOURCE, "ترکیب «بی‌چون‌وچرا» با نیم‌فاصله نوشته می‌شود.");
    }

    for (const match of collectMatches(inputText, SPACED_PATTERN)) {
      if (isPartOfLexicalizedGiyPhrase(inputText, match, context)) continue;
      const stem = match[2];
      if (hasFeature(stem, "biLexicalized", context)) {
        add(match, "بی" + stem, sourceFor(stem, context), "این واژه به‌صورت پیوسته نوشته می‌شود.");
      } else if (hasFeature(stem, "biPrefix", context)) {
        add(match, "بی‌" + stem, sourceFor(stem, context), "پیشوند «بی» با نیم‌فاصله به واژهٔ پس از خود متصل می‌شود.");
      }
    }

    for (const match of collectMatches(inputText, HALF_SPACED_PATTERN)) {
      const stem = match[2];
      if (hasFeature(stem, "biLexicalized", context)) {
        add(match, "بی" + stem, sourceFor(stem, context), "این واژه به‌صورت پیوسته نوشته می‌شود.");
      } else if (hasFeature(stem, "biPreposition", context)) {
        add(match, "بی " + stem, sourceFor(stem, context), "«بی» در نقش حرف اضافه با فاصلهٔ کامل نوشته می‌شود.");
      }
    }

    for (const match of collectMatches(inputText, ATTACHED_PATTERN)) {
      const stem = match[2];
      if (hasFeature(stem, "biPrefix", context)) {
        add(match, "بی‌" + stem, sourceFor(stem, context), "پیشوند «بی» با نیم‌فاصله به واژهٔ پس از خود متصل می‌شود.");
      } else if (hasFeature(stem, "biPreposition", context)) {
        add(match, "بی " + stem, sourceFor(stem, context), "«بی» در نقش حرف اضافه با فاصلهٔ کامل نوشته می‌شود.");
      }
    }

    return diagnostics;
  }
});

const ambiguousPrefixBiRule = Object.freeze({
  id: "fa.halfspace.prefix-bi-ambiguous",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze(inputText, context = {}) {
    const diagnostics = [];
    const specialRanges = collectMatches(inputText, CHON_PATTERN).map((match) => ({
      start: match.index + match[1].length,
      end: match.index + match[0].length
    }));
    for (const match of collectMatches(inputText, SPACED_PATTERN)) {
      if (isPartOfLexicalizedGiyPhrase(inputText, match, context)) continue;
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      if (specialRanges.some((range) => overlaps({ start, end }, range))) continue;
      const stem = match[2];
      if (hasFeature(stem, "biLexicalized", context) ||
          hasFeature(stem, "biPrefix", context) ||
          hasFeature(stem, "biPreposition", context)) continue;
      diagnostics.push({
        start,
        end,
        text: inputText.slice(start, end),
        message: "نقش «بی» روشن نیست؛ اگر پیشوند باشد نیم‌فاصله و اگر حرف اضافه باشد فاصلهٔ کامل درست است.",
        replacements: ["بی‌" + stem],
        autoFix: null,
        source: SOURCE
      });
    }
    return diagnostics;
  }
});

const prefixBiRules = Object.freeze([prefixBiRule, ambiguousPrefixBiRule]);

module.exports = {
  prefixBiRules,
  prefixBiRule,
  ambiguousPrefixBiRule
};
