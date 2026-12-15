"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۰–۴۱، بخش «ها (نشانهٔ جمع)»",
  url: "https://motamem.org/wp-content/uploads/2025/10/Dastour-e-Khat-1402.pdf"
});
const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const LETTERS = "[\\p{L}\\p{M}\\u200c]+";
const SUFFIX = "(?:یشان|یتان|یمان|یی|یم|یت|یش|ی|شون|مون|تون|ش)?";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";
const SPACED_PATTERN = new RegExp(BOUNDARY + "(" + LETTERS + ") +ها(" + SUFFIX + ")" + END, "gu");
const ATTACHED_PATTERN = new RegExp(BOUNDARY + "(" + LETTERS + ")ها(" + SUFFIX + ")" + END, "gu");
const NON_PLURAL_WORDS = new Set([
  "تنها", "تنهایی", "رها", "بها", "آها", "مها", "سها",
  "فقها", "سفها", "انتها", "اشتها", "منتها", "منها", "منهای",
  "گرانبها", "خونبها", "کمبها", "پربها"
]);
const NON_JOINING = new Set(["ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و", "أ", "إ", "ؤ", "ٱ"]);
function cleanStem(stem) { return stem.replace(/\\u200c+$/u, ""); }
function joinWithHalfSpace(stem, suffix = "ها") {
  const clean = cleanStem(stem);
  const last = [...clean].pop() || "";
  return clean + (NON_JOINING.has(last) ? "" : "\\u200c") + suffix;
}
function isNonPlural(stem, suffix) {
  return NON_PLURAL_WORDS.has(cleanStem(stem) + "ها" + suffix);
}
function hasLexiconRequirement(stem, context) {
  const lexicon = context && context.lexicon;
  if (lexicon === undefined || lexicon === null) return false;
  if (typeof lexicon.hasFeature !== "function") {
    throw new TypeError("context.lexicon must provide hasFeature(form, featureName, expectedValue)");
  }
  return lexicon.hasFeature(cleanStem(stem), "pluralHaRequired", true);
}
function isMandatorySeparate(stem, context) {
  const clean = cleanStem(stem);
  return hasLexiconRequirement(clean, context) || clean.endsWith("ی") ||
    clean.endsWith("ط") || clean.endsWith("ظ");
}
function makeReport(inputText, match, stem, suffix, options) {
  const start = match.index + match[1].length;
  const end = match.index + match[0].length;
  const original = inputText.slice(start, end);
  const replacement = joinWithHalfSpace(stem, "ها" + suffix);
  if (original === replacement) return null;
  return {
    start, end, text: original, message: options.message,
    replacements: [replacement],
    ...(options.autoFix ? { autoFix: { replacement, policy: "safe-only" } } : {})
  };
}
function scan(inputText, pattern, classify) {
  const reports = [];
  pattern.lastIndex = 0;
  for (const match of inputText.matchAll(pattern)) {
    const report = classify(inputText, match, match[2], match[3] || "");
    if (report) reports.push(report);
  }
  return reports;
}
const spacedPluralHaRule = Object.freeze({
  id: "fa.halfspace.plural-ha-spacing", category: "orthography",
  defaultEnabled: true, defaultSeverity: "error", source: SOURCE,
  autoFixPolicy: "safe-only", modes: Object.freeze(["typing", "review"]),
  analyze(inputText) {
    return scan(inputText, SPACED_PATTERN, (text, match, stem, suffix) =>
      makeReport(text, match, stem, suffix, {
        message: "نشانۀ جمع «ها» با فاصلهٔ کامل از واژهٔ پیشین نوشته نمی‌شود.",
        autoFix: true
      })
    );
  }
});
const requiredPluralHaRule = Object.freeze({
  id: "fa.halfspace.plural-ha-required", category: "orthography",
  defaultEnabled: true, defaultSeverity: "error", source: SOURCE,
  autoFixPolicy: "safe-only", modes: Object.freeze(["typing", "review"]),
  analyze(inputText, context = {}) {
    return scan(inputText, ATTACHED_PATTERN, (text, match, stem, suffix) => {
      if (isNonPlural(stem, suffix) || !isMandatorySeparate(stem, context)) return null;
      const replacement = joinWithHalfSpace(stem, "ها" + suffix);
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const original = text.slice(start, end);
      if (original === replacement) return null;
      return {
        start, end, text: original,
        message: "طبق موارد الزامی دستور خط، نشانۀ جمع «ها» در این واژه باید جدا نوشته شود.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" }
      };
    });
  }
});
const recommendedPluralHaRule = Object.freeze({
  id: "fa.halfspace.plural-ha-recommended", category: "orthography",
  defaultEnabled: true, defaultSeverity: "suggestion", source: SOURCE,
  autoFixPolicy: "never", modes: Object.freeze(["typing", "review"]),
  analyze(inputText, context = {}) {
    return scan(inputText, ATTACHED_PATTERN, (text, match, stem, suffix) => {
      if (isNonPlural(stem, suffix) || isMandatorySeparate(stem, context)) return null;
      return makeReport(text, match, stem, suffix, {
        message: "جدانویسی نشانۀ جمع «ها» توصیه می‌شود؛ صورت پیوسته نیز درست است."
      });
    });
  }
});
const pluralHaRules = Object.freeze([spacedPluralHaRule, requiredPluralHaRule, recommendedPluralHaRule]);
module.exports = { pluralHaRules, spacedPluralHaRule, requiredPluralHaRule, recommendedPluralHaRule };
