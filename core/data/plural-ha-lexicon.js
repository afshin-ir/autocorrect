"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1401",
    title: "دستور خط فارسی (ویرایش جدید)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://motamem.org/wp-content/uploads/2025/10/Dastour-e-Khat-1402.pdf",
    version: "۱۴۰۱",
    attribution: "فرهنگستان زبان و ادب فارسی؛ بخش «ها (نشانهٔ جمع)»، صفحات چاپی ۴۰ و ۴۱"
  }
]);

const entries = Object.freeze([
  ...["آنزیم", "پوزیتویست", "فرمالیست", "مارکسیالیست", "ویتامین"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "foreign-example", foreignExample: true }
  })),
  ...["پیش‌بینی", "حساسیت", "دانستنی", "نشست"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "toothy-example", toothyExample: true }
  })),
  ...["سعدی", "فردوسی", "مولوی", "هدایت"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "proper-name-example", properNameExample: true }
  })),
  ...["خانه", "میوه", "پله", "سفینه"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "silent-he", finalHe: "silent" }
  })),
  {
    form: "فقیه", sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "pronounced-he-example", finalHe: "pronounced" }
  },
  {
    form: "بمب", sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "explicit-example" }
  },
  ...["خط‌مشی", "زردپی", "نی"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { pluralHaRequired: true, pluralHaReason: "final-ya" }
  }))
]);

const pluralHaLexicon = createLexicon({ sources, entries });

module.exports = {
  pluralHaLexicon
};
