"use strict";
// Examples and printed-page locators are reconciled with the 1404 Word edition.
// Keep ambiguous compound-number examples suggestion-only.
const SOURCE_NUMBERS_P67_68 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۷–۶۸، قواعد عددنویسی",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const SEPARATOR = "[ \\u200c\\u00a0]";
function escapeRegExp(value) {
  return value.replace(/[.*+?^\${}()|[\]\\]/g, "\\$&");
}
const ENTRIES = Object.freeze([
  // Printed page 67: number compounds. Keep these suggestions context-sensitive.
  { parts: ["۴۷", "سالگی"], separators: [""], kind: "compound", autoFix: false },
  { parts: ["پنج", "تن"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["پنج", "لایه"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["سی", "سالگی"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["شش", "دانگ"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["هشت", "بهشت"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["هفت", "گنبد"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["یک", "خوابه"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["دوهزار", "و", "پانصد", "ساله"], separators: ["", "", ""], kind: "compound", autoFix: false },
  { parts: ["ده", "پانزده"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["ده", "چرخ"], separators: ["‌"], kind: "compound", autoFix: false },
  { parts: ["هفت", "فلک"], separators: ["‌"], kind: "compound", autoFix: false },
  // Printed page 67: mathematical numbers without waw.
  { parts: ["یک", "صد"], separators: ["‌"], accepted: ["یکصد"], kind: "cardinal", autoFix: true },
  { parts: ["چهار", "صد"], separators: [""], kind: "cardinal", autoFix: true },
  { parts: ["شش", "صد"], separators: ["‌"], accepted: ["ششصد"], kind: "cardinal", autoFix: true },
  { parts: ["هفت", "صد"], separators: ["‌"], accepted: ["هفتصد"], kind: "cardinal", autoFix: true },
  { parts: ["هشت", "صد"], separators: ["‌"], accepted: ["هشتصد"], kind: "cardinal", autoFix: true },
  { parts: ["دو", "هزار"], separators: [""], kind: "cardinal", autoFix: true },
  { parts: ["یازده", "هزار"], separators: ["‌"], kind: "cardinal", autoFix: true },
  { parts: ["یک", "میلیون"], separators: ["‌"], kind: "cardinal", autoFix: true },
  { parts: ["صد", "میلیارد"], separators: [""], kind: "cardinal", autoFix: true },
  // Printed page 67: mathematical numbers with waw.
  { parts: ["بیست", "و", "یک"], separators: [" ", " "], kind: "waw-cardinal", autoFix: true },
  { parts: ["نود", "و", "پنج"], separators: [" ", " "], kind: "waw-cardinal", autoFix: true },
  { parts: ["یک‌صد", "و", "پنجاه", "و", "نه"], separators: [" ", " ", " ", " "], kind: "waw-cardinal", autoFix: true },
  { parts: ["هزار", "و", "دویست", "و", "شصت", "و", "سه"], separators: [" ", " ", " ", " ", " ", " "], kind: "waw-cardinal", autoFix: true },
  // Printed page 68: ordinal numbers.
  { parts: ["بیست", "و", "سوم"], separators: [" ", " "], kind: "ordinal", autoFix: true },
  { parts: ["سی", "و", "یکمین"], separators: [" ", " "], kind: "ordinal", autoFix: true },
  { parts: ["یک", "صد", "و", "چهل", "و", "چهارم"], separators: ["‌", " ", " ", " ", " "], kind: "ordinal", autoFix: true },
  { parts: ["دوهزار", "و", "شش‌صدمین"], separators: [" ", " "], kind: "ordinal", autoFix: true },
  // Printed page 68: fractional numbers.
  { parts: ["یک", "چهارم"], separators: ["‌"], kind: "fraction", autoFix: true },
  { parts: ["دو", "پنجم"], separators: [""], kind: "fraction", autoFix: true },
  { parts: ["چهار", "ششم"], separators: [""], kind: "fraction", autoFix: true },
  { parts: ["هفت", "دهم"], separators: ["‌"], kind: "fraction", autoFix: true }
]);
function canonicalForm(entry) {
  return entry.parts.map((part, index) => index === 0 ? part : entry.separators[index - 1] + part).join("");
}
function analyzeNumberWriting(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];
  for (const entry of ENTRIES) {
    if (entry.parts.length < 2) continue;
    const patternBody = entry.parts.map(escapeRegExp).join(SEPARATOR + "*");
    const pattern = new RegExp(BOUNDARY + "(" + patternBody + ")" + END, "gu");
    const canonical = canonicalForm(entry);
    for (const match of inputText.matchAll(pattern)) {
      const actual = match[2];
      if (actual === canonical || (entry.accepted || []).includes(actual)) continue;
      const start = match.index + match[1].length;
      const end = start + actual.length;
      const autoFix = entry.autoFix ? { replacement: canonical, policy: "safe-only" } : null;
      diagnostics.push({
        start, end, text: actual,
        message: entry.autoFix
          ? "طبق نمونهٔ عددنویسی در دستور خط، صورت «" + canonical + "» نوشته می‌شود."
          : "اگر مقصود ترکیب واژگانیِ نمونهٔ کتاب باشد، صورت «" + canonical + "» است؛ این مورد به‌دلیل احتمال ساخت نحوی آزاد فقط پیشنهاد می‌شود.",
        replacements: [canonical],
        severity: autoFix ? "error" : "suggestion",
        autoFix, source: SOURCE_NUMBERS_P67_68
      });
    }
  }
  const modeFiltered = context.mode === "typing" ? diagnostics.filter((item) => item.autoFix !== null) : diagnostics;
  return modeFiltered.sort((a, b) => a.start - b.start || b.end - a.end).filter((item, index, all) =>
    !all.slice(0, index).some(previous => Math.max(previous.start, item.start) < Math.min(previous.end, item.end))
  );
}
const numberWritingRule = Object.freeze({
  id: "fa.numbers.explicit-examples",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE_NUMBERS_P67_68,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeNumberWriting
});
module.exports = { numberWritingRule, analyzeNumberWriting, NUMBER_ENTRIES: ENTRIES };
