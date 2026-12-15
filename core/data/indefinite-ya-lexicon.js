"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1401",
    title: "دستور خط فارسی (ویرایش جدید)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
    version: "۱۴۰۱",
    attribution: "فرهنگستان زبان و ادب فارسی"
  }
]);

const entries = Object.freeze([
  {
    form: "خانه",
    sourceId: "academy-orthography-1401",
    features: { finalHe: "silent" }
  },
  {
    form: "خسته",
    sourceId: "academy-orthography-1401",
    features: { finalHe: "silent" }
  },
  {
    form: "گره",
    sourceId: "academy-orthography-1401",
    features: { finalHe: "pronounced" }
  },
  ...["توجیه", "گروه", "فرمانده", "مشابه", "مواجه", "بازده", "منزه", "مشتبه", "تنبه", "متنبه", "وجه", "فقیه", "سفیه", "شبیه", "کریه", "وجیه", "نزیه", "تنبیه", "تشبیه", "توجیه", "تنزیه", "موجه", "ابله", "مکروه", "کوه", "شکوه", "انبوه", "اندوه", "ستوه", "فقه", "واله", "سپه"].map((form) => ({
    form,
    sourceId: "vajban-pronounced-he-classification",
    features: { finalHe: "pronounced" }
  }))
]);

const sourcesWithVajban = Object.freeze([
  ...sources,
  {
    id: "vajban-pronounced-he-classification",
    title: "Vajban 1.24.0 final-he rule classification",
    license: "PolyForm Noncommercial 1.0.0",
    url: "https://github.com/NavidBerahmand/vajban/blob/9c40ace8a4a21fbabf018c7bb49790b491c9ccba/packages/textlint-rule-preset-farhangestan/src/util/words.ts",
    version: "1.24.0",
    attribution: "Copyright (c) 2026 Navid Berahmand (https://berahmand.com)"
  }
]);

const indefiniteYaLexicon = createLexicon({ sources: sourcesWithVajban, entries });

module.exports = {
  indefiniteYaLexicon
};
