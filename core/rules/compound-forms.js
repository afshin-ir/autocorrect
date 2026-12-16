"use strict";

const SOURCE_PAGE_68 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۸، بندهای ۱۱ تا ۱۳: ترکیب با های غیرملفوظ، اسم خاص و صفت مرکب",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_])";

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
  // Printed page 68, clause 12: proper-name compounds.
  { trigger: "تهران گردی", replacements: ["تهران‌گردی", "تهرانگردی"] },
  { trigger: "حافظ پژوهی", replacements: ["حافظ‌پژوهی", "حافظپژوهی"] },
  { trigger: "سعدی صفت", replacements: ["سعدی‌صفت", "سعدیصفت"] },
  { trigger: "عیسی دم", replacements: ["عیسی‌دم", "عیسیدم"] },

  // Printed page 68, clause 13: exact compound-adjective examples.
  { trigger: "اجل رسیده", replacements: ["اجل‌رسیده", "اجلرسیده"] },
  { trigger: "اخلال کننده", replacements: ["اخلال‌کننده", "اخلالکننده"] },
  { trigger: "ازدحام خبر", replacements: ["ازدحام‌خبر", "ازدحامخبر"] },
  { trigger: "از ما بهتران", replacements: ["ازمابهتران", "ازما‌بهتران"] },
  { trigger: "از خدا بی خبر", replacements: ["ازخدابی‌خبر", "ازخدابیخبر"] },
  { trigger: "بادمجان دورقاب چین", replacements: ["بادمجان\u200cدورقاب\u200cچین", "بادمجان"+"دورقاب"+"چین"] },
  { trigger: "پاک دامن", replacements: ["پاک‌دامن", "پاکدامن"] },
  { trigger: "پاک رأی", replacements: ["پاک‌رأی", "پاکرأی"] },
  { trigger: "پر رفت و آمد", replacements: ["پررفت‌وآمد", "پر‌رفت‌وآمد"] },
  { trigger: "پر فروش", replacements: ["پرفروش", "پر‌فروش"] },
  { trigger: "تمام وقت", replacements: ["تمام‌وقت", "تماموقت"] },
  { trigger: "حق شناس", replacements: ["حق‌شناس", "حقشناس"] },
  { trigger: "حقیقت جو", replacements: ["حقیقت‌جو", "حقیقتجو"] },
  { trigger: "خوش برخورد", replacements: ["خوش‌برخورد", "خوشبرخورد"] },
  { trigger: "درس خوان", replacements: ["درس‌خوان", "درسخوان"] },
  { trigger: "زمین خوار", replacements: ["زمین‌خوار", "زمینخوار"] },
  { trigger: "سیه چشم", replacements: ["سیه‌چشم", "سیهچشم"] },
  { trigger: "شاه نشین", replacements: ["شاه‌نشین", "شاهنشین"] },
  { trigger: "عافیت طلب", replacements: ["عافیت‌طلب", "عافیتطلب"] },
  { trigger: "مصلحت بین", replacements: ["مصلحت‌بین", "مصلحتبین"] },
  { trigger: "نمک پرورده", replacements: ["نمک‌پرورده", "نمکپرورده"] },
  { trigger: "نیک بخت", replacements: ["نیک‌بخت", "نیکبخت"] },
  { trigger: "یاری دهنده", replacements: ["یاری‌دهنده", "یاریدهنده"] }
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

function analyzeCompoundForms(inputText) {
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
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.trigger) + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + entry.trigger.length;
      const report = makeReport(inputText, start, end, [...entry.replacements], {
        autoFix: false,
        message: "طبق بندهای ۱۲ و ۱۳ صفحهٔ ۶۸، نیم‌فاصله یا پیوسته‌نویسی مجاز است؛ یکی از صورت‌های معیار را انتخاب کنید."
      });
      if (report) diagnostics.push(report);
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

const compoundFormsRule = Object.freeze({
  id: "fa.compounds.page66-explicit-forms",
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
