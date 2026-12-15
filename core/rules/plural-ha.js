"use strict";

const SUFFIX = "(?:هایشان|هایمان|هایتان|هایش|هایم|هایت|های|ها)";
const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const LETTERS = "[\\p{L}\\p{M}\\u200c]+";
const SPACED_PATTERN = new RegExp(
  BOUNDARY + "(" + LETTERS + ") +(" + SUFFIX + ")(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);
const ATTACHED_PATTERN = new RegExp(
  BOUNDARY + "(" + LETTERS + "?)(" + SUFFIX + ")(?=$|[^\\p{L}\\p{M}\\p{N}_])",
  "gu"
);

const EXCEPTIONS = Object.freeze(["تنها", "رها", "بها", "آها", "مها"]);

function isException(stem, suffix) {
  const wholeWord = stem.replace(/\u200c+$/u, "") + suffix;
  return EXCEPTIONS.some((exception) => wholeWord.startsWith(exception));
}

function makeDiagnostic(inputText, match, stem, suffix) {
  const cleanStem = stem.replace(/\u200c+$/u, "");
  const start = match.index + match[1].length;
  const end = start + match[2].length + match[3].length;
  const original = inputText.slice(start, end);
  const replacement = cleanStem + "\u200c" + suffix;

  if (original === replacement || isException(cleanStem, suffix)) return null;

  return {
    start,
    end,
    text: original,
    message: "نشانۀ جمع «ها» در این قاعده با نیم‌فاصله نوشته می‌شود.",
    replacements: [replacement],
    autoFix: {
      replacement,
      policy: "safe-only"
    }
  };
}

const pluralHaRule = Object.freeze({
  id: "fa.halfspace.plural-ha",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: null,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText) {
    const diagnostics = [];
    const occupied = [];

    SPACED_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(SPACED_PATTERN)) {
      const report = makeDiagnostic(inputText, match, match[2], match[3]);
      if (report) {
        diagnostics.push(report);
        occupied.push([report.start, report.end]);
      }
    }

    ATTACHED_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(ATTACHED_PATTERN)) {
      const start = match.index + match[1].length;
      const end = start + match[2].length + match[3].length;
      if (occupied.some(([left, right]) => start < right && left < end)) continue;

      const report = makeDiagnostic(inputText, match, match[2], match[3]);
      if (report) diagnostics.push(report);
    }

    return diagnostics;
  }
});

module.exports = {
  pluralHaRule
};
