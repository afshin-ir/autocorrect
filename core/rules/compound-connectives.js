"use strict";

const SOURCE_P71_73 = Object.freeze({
  title: "دستور خط فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۷۱–۷۳، فاصله‌گذاری در حروف اضافهٔ مرکب و حروف ربط مرکب",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";
const SEPARATOR = "[ \\u200c]*";

function escapeRegExp(value) {
  return value.replace(/[.*+?^{}()|[\\]\\\\]/g, "\\\\$&");
}

function makeEntry(tokens, separators, options = {}) {
  return Object.freeze({
    tokens: Object.freeze(tokens),
    separators: Object.freeze(separators),
    replacement: tokens.map((token, index) =>
      index === 0 ? token : separators[index - 1] + token
    ).join(""),
    group: options.group,
    autoFix: options.autoFix === true,
    note: options.note || null
  });
}

const ENTRIES = Object.freeze([
  ...[
    [["از", "جهت"], [""]],
    [["از", "طریق"], [""]],
    [["از", "لحاظ"], [""]],
    [["از", "نظر"], [""]],
    [["بر", "اساس"], [""]],
    [["بر", "حسب"], [""]],
    [["بر", "خلاف"], [""]],
    [["به", "سبب"], ["‌"]],
    [["به", "طور"], ["‌"]],
    [["بعد", "از"], [""]],
    [["به", "علاوه"], ["‌"]],
    [["به", "وسیلۀ"], ["‌"]],
    [["پیش", "از"], ["‌"]],
    [["در", "ضمن"], [""]],
    [["راجع", "به"], ["‌"]],
    [["علاوه", "بر"], ["‌"]],
    [["مبنی", "بر"], ["‌"]]
  ].map(([tokens, separators]) => makeEntry(tokens, separators, {
    group: "compound-preposition", autoFix: true
  })),

  ...[
    ["از", "برای", "خاطر"],
    ["با", "توجه", "به"]
  ].map((tokens) => makeEntry(tokens, [" ", " "], {
    group: "three-part-preposition", autoFix: true
  })),

  ...[
    [["آنجا", "که"], [""]],
    [["آن", "گاه", "که"], ["‌", ""]],
    [["از", "آنجا", "که"], ["", ""]],
    [["از", "آن", "که"], ["", ""]],
    [["از", "این", "که"], ["", ""]],
    [["از", "بهر", "آن", "که"], ["", "", ""]],
    [["با", "آن", "که"], ["", ""]],
    [["با", "این", "که"], ["", ""]],
    [["بی", "آن", "که"], ["‌", ""]],
    [["چنان", "که"], ["‌"]],
    [["چون", "که"], ["‌"]],
    [["در", "حالی", "که"], ["", "‌"]],
    [["در", "صورتی", "که"], ["", "‌"]],
    [["زیرا", "که"], [""]],
    [["همین", "که"], ["‌"]]
  ].map(([tokens, separators]) => makeEntry(tokens, separators, {
    group: "conjunction-with-ke", autoFix: true
  })),

  makeEntry(["بل", "که"], [""], {
    group: "conjunction-exception", autoFix: true
  }),

  ...[
    [["آن", "گونه", "که"], ["‌", " "]],
    [["این", "طور", "که"], ["‌", " "]],
    [["به", "طوری", "که"], ["‌", " "]],
    [["به", "گونه‌ای", "که"], ["‌", " "]],
    [["به", "نحوی", "که"], ["‌", " "]]
  ].map(([tokens, separators]) => makeEntry(tokens, separators, {
    group: "open-conjunction-with-ke",
    autoFix: false,
    note: "جزء اسمیِ پیش از «که» در این ساخت باز است؛ میان آن و «که» فاصلهٔ کامل می‌آید."
  })),

  ...[
    [["از", "این", "رو"], ["", "‌"]],
    [["از", "این", "گذشته"], ["", "‌"]],
    [["از", "سوی", "دیگر"], ["", "‌"]],
    [["با", "این", "همه"], ["", "‌"]],
    [["با", "وجود", "این"], ["", ""]],
    [["بنا", "بر", "این"], ["", ""]],
    [["به", "این", "ترتیب"], ["‌", "‌"]],
    [["به", "این", "علت"], ["‌", "‌"]],
    [["در", "ضمن"], [""]],
    [["و", "گرنه"], [""]]
  ].map(([tokens, separators]) => makeEntry(tokens, separators, {
    group: "conjunction-without-ke", autoFix: true
  })),

  ...[
    ["به", "هر", "دلیل", "که"],
    ["به", "هر", "سبب", "که"],
    ["به", "هر", "علت", "که"]
  ].map((tokens) => makeEntry(tokens, [" ", " ", " "], {
    group: "long-conjunction", autoFix: true
  }))
]);

function analyzeCompoundConnectives(inputText) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];

  for (const entry of ENTRIES) {
    const body = entry.tokens.map(escapeRegExp).join(SEPARATOR);
    const pattern = new RegExp(BOUNDARY + "(" + body + ")" + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const actual = match[2];
      if (actual === entry.replacement) continue;
      const start = match.index + match[1].length;
      const end = start + actual.length;
      const autoFix = entry.autoFix
        ? { replacement: entry.replacement, policy: "safe-only" }
        : null;
      diagnostics.push({
        start,
        end,
        text: actual,
        message: entry.note || (
          entry.group === "long-conjunction"
            ? "طبق تبصرهٔ صفحهٔ ۷۳، میان اجزای این حرف ربطِ بیش از سه‌جزئی فاصلهٔ کامل می‌آید."
            : "طبق نمونهٔ صریح صفحات ۷۱ تا ۷۳، فاصله‌گذاری این حرف اضافه یا حرف ربط مرکب باید اصلاح شود."
        ),
        replacements: [entry.replacement],
        severity: autoFix ? "error" : "suggestion",
        autoFix,
        source: SOURCE_P71_73
      });
    }
  }

  const seen = new Set();
  return diagnostics
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((item) => {
      const key = item.start + ":" + item.end;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const compoundConnectivesRule = Object.freeze({
  id: "fa.compounds.prepositions-conjunctions",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE_P71_73,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeCompoundConnectives
});

module.exports = { compoundConnectivesRule, analyzeCompoundConnectives, ENTRIES };
