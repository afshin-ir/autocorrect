"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1404",
    title: "دستور خطّ فارسی (ویراست دوم)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    version: "۱۴۰۴",
    attribution: "فرهنگستان زبان و ادب فارسی"
  }
]);

const entries = Object.freeze([
  ...["آنزیم", "پوزیسیون", "فرمالیست", "مارکسیست", "ویتامین"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "foreign-example", foreignExample: true }
  })),
  ...["پیش‌بینی", "حساسیت", "دانستنی", "نشست"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "toothy-example", toothyExample: true }
  })),
  ...["سعدی", "فردوسی", "مولوی", "هدایت"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "proper-name-example", properNameExample: true }
  })),
  ...["خانه", "میوه"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "silent-he", finalHe: "silent" }
  })),
  ...["بمب", "پله", "سفینه", "فقیه"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "pronounced-he-example", finalHe: "pronounced" }
  })),
  ...["خط‌مشی", "زردپی", "نی"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { pluralHaRequired: true, pluralHaReason: "final-ya" }
  }))
]);

const pluralHaLexicon = createLexicon({ sources, entries });

module.exports = {
  pluralHaLexicon
};
