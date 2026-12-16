"use strict";

const SOURCE_PAGE_68 = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۸، بندهای ۱۱ تا ۱۳: ترکیب با های غیرملفوظ، اسم خاص و صفت مرکب",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";

const REQUIRED_ZWNJ = Object.freeze([
  ["بهانه گیر", "بهانه‌گیر"],
  ["بهانهگیر", "بهانه‌گیر"],
  ["پایه دار", "پایه‌دار"],
  ["پایهدار", "پایه‌دار"],
  ["کناره گیر", "کناره‌گیر"],
  ["کنارهگیر", "کناره‌گیر"]
].map(([trigger, replacement]) => Object.freeze({ trigger, replacement })));

const CANONICAL_SHORT_FORMS = Object.freeze(["دانشجو", "رهبر", "کامران", "نامزد"]);

const ALTERNATIVE_FORMS = Object.freeze([
  // Printed page 68, clause 12: proper-name compounds, in the exact book forms.
  { trigger: "تهران گردی", replacements: ["تهران‌گردی"] },
  { trigger: "حافظ پژوهی", replacements: ["حافظ‌پژوهی"] },
  { trigger: "سعدی صفت", replacements: ["سعدی‌صفت"] },
  { trigger: "عیسی دم", replacements: ["عیسی‌دم"] },

  // Printed page 68, clause 13: exact compound-adjective examples.
  { trigger: "اجل رسیده", replacements: ["اجل‌رسیده"] },
  { trigger: "اخلال کننده", replacements: ["اخلال‌کننده"] },
  { trigger: "از خدا بی خبر", replacements: ["ازخدابی‌خبر"] },
  { trigger: "از ما بهتران", replacements: ["ازمابهتران"] },
  { trigger: "بادمجان دورقاب چین", replacements: ["بادمجان‌دورقاب‌چین"] },
  { trigger: "پاک دامن", replacements: ["پاک‌دامن"] },
  { trigger: "پاک رأی", replacements: ["پاک‌رأی"] },
  { trigger: "پر رفت و آمد", replacements: ["پررفت‌وآمد"] },
  { trigger: "پر فروش", replacements: ["پرفروش"] },
  { trigger: "تمام وقت", replacements: ["تمام‌وقت"] },
  { trigger: "حق شناس", replacements: ["حق‌شناس"] },
  { trigger: "حقیقت جو", replacements: ["حقیقت‌جو"] },
  { trigger: "خوش برخورد", replacements: ["خوش‌برخورد"] },
  { trigger: "درس خوان", replacements: ["درس‌خوان"] },
  { trigger: "زمین خوار", replacements: ["زمین‌خوار"] },
  { trigger: "سیه چشم", replacements: ["سیه‌چشم"] },
  { trigger: "شاه نشین", replacements: ["شاه‌نشین"] },
  { trigger: "عافیت طلب", replacements: ["عافیت‌طلب"] },
  { trigger: "مصلحت بین", replacements: ["مصلحت‌بین"] },
  { trigger: "نمک پرورده", replacements: ["نمک‌پرورده"] },
  { trigger: "نیک بخت", replacements: ["نیک‌بخت"] },
  { trigger: "یاری دهنده", replacements: ["یاری‌دهنده"] }
].map((entry) => Object.freeze({
  trigger: entry.trigger,
  replacements: Object.freeze(entry.replacements)
})));

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeReport(inputText, start, end, replacements, options = {}) {
  const text = inputText.slice(start, end);
  if (!text || replacements.includes(text)) return null;
  const autoFix = options.autoFix
    ? { replacement: replacements[0], policy: "safe-only" }
    : null;
  return {
    start,
    end,
    text,
    message: options.message || "طبق نمونه‌های صفحهٔ ۶۸ دستور خط، این ترکیب با فاصلهٔ کامل نوشته نمی‌شود.",
    replacements,
    severity: autoFix ? "error" : "suggestion",
    autoFix,
    source: SOURCE_PAGE_68
  };
}

function analyzeCompoundForms(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];

  for (const entry of REQUIRED_ZWNJ) {
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.trigger) + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + entry.trigger.length;
      const report = makeReport(inputText, start, end, [entry.replacement], {
        autoFix: true,
        message: "طبق بند ۱۱ صفحهٔ ۶۸، این ترکیب باید با نیم‌فاصله نوشته شود."
      });
      if (report) diagnostics.push(report);
    }
  }

  for (const entry of ALTERNATIVE_FORMS) {
    if (context.mode === "typing") break;
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.trigger) + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + entry.trigger.length;
      const report = makeReport(inputText, start, end, [...entry.replacements], {
        autoFix: false,
        message: "طبق نمونهٔ صریح بندهای ۱۲ و ۱۳ صفحهٔ ۶۸، این ترکیب به این صورت نوشته می‌شود؛ انتخاب نهایی با شماست."
      });
      if (report) diagnostics.push(report);
    }
  }

  const modeFiltered = context.mode === "typing"
    ? diagnostics.filter((item) => item.autoFix !== null)
    : diagnostics;
  const seen = new Set();
  return modeFiltered
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((item) => {
      const key = item.start + ":" + item.end;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const compoundFormsRule = Object.freeze({
  id: "fa.compounds.page68-explicit-forms",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: SOURCE_PAGE_68,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeCompoundForms
});

module.exports = {
  compoundFormsRule,
  analyzeCompoundForms,
  REQUIRED_ZWNJ,
  ALTERNATIVE_FORMS,
  CANONICAL_SHORT_FORMS
};
