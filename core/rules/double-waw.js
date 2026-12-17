"use strict";

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۵۹، واژه‌های دارای هجای میانی و پایانی «ـووـ»"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";

const ENTRIES = Object.freeze([
  ["طاوس", "طاووس"],
  ["کیکاوس", "کیکاووس"],
  ["لهاور", "لهاوور"]
].map(([trigger, replacement]) => Object.freeze({ trigger, replacement })));

function analyzeDoubleWaw(inputText) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];
  for (const entry of ENTRIES) {
    const pattern = new RegExp(BOUNDARY + "(" + entry.trigger + ")" + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + match[2].length;
      diagnostics.push({
        start,
        end,
        text: match[2],
        message: "در نمونه‌های صفحهٔ ۶۰، این واژه با دو واو نوشته شده است؛ املای شناسنامه‌ای/ثبتی نام‌های خاص می‌تواند متفاوت باشد.",
        replacements: [entry.replacement],
        severity: "suggestion",
        autoFix: null,
        source: SOURCE
      });
    }
  }
  return diagnostics.sort((a, b) => a.start - b.start || b.end - a.end);
}

const doubleWawRule = Object.freeze({
  id: "fa.orthography.double-waw-explicit-examples",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze: analyzeDoubleWaw
});

module.exports = { doubleWawRule, analyzeDoubleWaw, DOUBLE_WAW_ENTRIES: ENTRIES };
