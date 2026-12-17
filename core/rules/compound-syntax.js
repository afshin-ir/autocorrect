"use strict";

const SOURCE_PAGES_69_70 = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۹–۷۰، ترکیب‌های اضافی، مصدرهای مرکب و گروهی و مشتق‌های آن‌ها",
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";

const SUGGESTIONS = Object.freeze([
  // Printed page 69: compounds with reduced or omitted ezafe.
  ...[
    ["آب لیمو", ["آب‌لیمو", "آبلیمو"]],
    ["آب میوه", ["آب‌میوه", "آبمیوه"]],
    ["تخت جمشید", ["تخت‌جمشید", "تختجمشید"]],
    ["تخم مرغ", ["تخم‌مرغ", "تخممرغ"]],
    ["حاصل ضرب", ["حاصل‌ضرب", "حاصلضرب"]],
    ["دست کم", ["دست‌کم", "دستکم"]],
    ["سیب زمینی", ["سیب‌زمینی", "سیبزمینی"]],
    ["شورای عالی", ["شورای‌عالی", "شورایعالی"]],
    ["صاحب منصب", ["صاحب‌منصب", "صاحبمنصب"]],
    ["صاحب نظر", ["صاحب‌نظر", "صاحبنظر"]],
    ["صرف نظر", ["صرف‌نظر", "صرفنظر"]],
    ["صورت جلسه", ["صورت‌جلسه", "صورتجلسه"]],
    ["هیئت مدیره", ["هیئت‌مدیره", "هیئتمدیره"]]
  ].map(([trigger, replacements]) => ({ trigger, replacements, group: "ezafe-compound" })),

  // Printed page 69: compounds and group verbs whose non-operator is separated from the light verb.
  ...[
    ["اختصاص‌دادن", ["اختصاص دادن"]],
    ["اختصاص داده‌بودیم", ["اختصاص داده بودیم"]],
    ["به‌دست‌آوردن", ["به دست آوردن"]],
    ["به‌دست‌خواهیم‌آورد", ["به دست خواهیم آورد"]],
    ["جابه‌جاکردن", ["جابه‌جا کردن"]],
    ["جابه‌جا‌کرده‌است", ["جابه‌جا کرده است"]],
    ["سخن‌گفتن", ["سخن گفتن"]],
    ["سخن‌گفتم", ["سخن گفتم"]]
  ].map(([trigger, replacements]) => ({ trigger, replacements, group: "compound-verb", autoFix: true })),

  // Printed page 69, note 1: derivatives of compound/group verbs.
  ...[
    ["آشتی کنان", ["آشتی‌کنان", "آشتیکنان"]],
    ["بازسازی شده", ["بازسازی‌شده", "بازسازیشده"]],
    ["از آب گذشته", ["ازآب‌گذشته", "ازآبگذشته"]],
    ["برون سپاری", ["برون‌سپاری", "برونسپاری"]],
    ["به کارگیری", ["به‌کارگیری", "بهکارگیری"]],
    ["تصمیم گیرنده", ["تصمیم‌گیرنده", "تصمیمگیرنده"]],
    ["چشم روشنی", ["چشم‌روشنی", "چشمروشنی"]],
    ["فیلم برداری", ["فیلم‌برداری", "فیلمبرداری"]],
    ["یاری دهنده", ["یاری‌دهنده", "یاریدهنده"]]
  ].map(([trigger, replacements]) => ({ trigger, replacements, group: "verbal-derivative" })),

].map((entry) => Object.freeze({
  trigger: entry.trigger,
  replacements: Object.freeze(entry.replacements),
  group: entry.group,
  autoFix: entry.autoFix === true
})));

const ACCEPTED_JOINED_EXCEPTIONS = Object.freeze([
  "آبرو", "تختخواب", "رختخواب",
  "پساب", "خوشاب", "دستاس", "زهاب", "گلاب", "مهاب",
  "شبنم", "کوهپایه", "گلبرگ"
]);

const ACCEPTED_ZWNJ_EXCEPTIONS = Object.freeze([
  "برون‌رفت", "بوم‌نگاشت", "بیرون‌شد", "ته‌نشست"
]);

const CONTEXTUAL_LEXICALIZED_NOUNS = Object.freeze([
  { canonical: "برونداد", accepted: ["برونداد"], ambiguousSequence: "برون داد" },
  { canonical: "پسماند", accepted: ["پسماند"], ambiguousSequence: "پس ماند" },
  { canonical: "پیشرفت", accepted: ["پیشرفت"], ambiguousSequence: "پیش رفت" },
  { canonical: "چشمداشت", accepted: ["چشمداشت"], ambiguousSequence: "چشم داشت" },
  { canonical: "رویداد", accepted: ["رویداد"], ambiguousSequence: "روی داد" },
  { canonical: "عملکرد", accepted: ["عملکرد"], ambiguousSequence: "عمل کرد" },
  { canonical: "گرامیداشت", accepted: ["گرامیداشت"], ambiguousSequence: "گرامی داشت" }
].map((entry) => Object.freeze({
  ...entry,
  accepted: Object.freeze(entry.accepted)
})));

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function analyzeCompoundSyntax(inputText, context = {}) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [];

  for (const entry of SUGGESTIONS) {
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.trigger) + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + entry.trigger.length;
      const text = inputText.slice(start, end);
      if (entry.replacements.includes(text)) continue;
      const autoFix = entry.autoFix
        ? { replacement: entry.replacements[0], policy: "safe-only" }
        : null;
      diagnostics.push({
        start,
        end,
        text,
        message: entry.group === "compound-verb"
          ? "در این نمونهٔ مصدر مرکب یا گروهی، جزء غیربن‌فعلی با فاصلهٔ کامل از همکرد نوشته می‌شود."
          : entry.group === "ezafe-compound"
            ? "اگر کسرهٔ اضافه در این ترکیب تخفیف یافته یا حذف شده باشد، یکی از این صورت‌ها را به کار ببرید؛ اگر کسره ملفوظ است، فاصلهٔ کامل درست است."
            : "این صورت در گروه مشتق‌های مصدر مرکب آمده است؛ پیش از تغییر، نقش اسمی/وصفی آن را از کاربرد فعلی در جمله تشخیص دهید.",
        replacements: [...entry.replacements],
        severity: autoFix ? "error" : "suggestion",
        autoFix,
        source: SOURCE_PAGES_69_70
      });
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

const compoundSyntaxRule = Object.freeze({
  id: "fa.compounds.pages69-70-explicit-forms",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "suggestion",
  source: SOURCE_PAGES_69_70,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeCompoundSyntax
});

module.exports = {
  compoundSyntaxRule,
  analyzeCompoundSyntax,
  SUGGESTIONS,
  ACCEPTED_JOINED_EXCEPTIONS,
  ACCEPTED_ZWNJ_EXCEPTIONS,
  CONTEXTUAL_LEXICALIZED_NOUNS
};
