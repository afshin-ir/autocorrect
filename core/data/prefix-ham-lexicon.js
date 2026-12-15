"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1401",
    title: "دستور خط فارسی (ویرایش جدید)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
    version: "۱۴۰۱",
    attribution: "فرهنگستان زبان و ادب فارسی؛ صفحهٔ چاپی ۴۰، بخش پیشوند «هم»"
  },
  {
    id: "legacy-project-rule",
    title: "رفتار پیشین افزونهٔ دستورخط",
    license: "Original project rule data",
    url: null,
    attribution: "فهرست‌های hamCompoundWords و hamExceptionWords در content.js؛ برای ردیابی رفتار قبلی"
  }
]);

const entries = Object.freeze([
  ...["اتاق", "بازی", "پایه", "قدم", "گروه", "نسل", "نگاشت", "مخرج", "وطن"].map((form) => ({
    form,
    sourceId: "academy-orthography-1401",
    features: { hamPrefixRequired: true }
  })),
  {
    form: "آهنگ",
    sourceId: "academy-orthography-1401",
    features: { hamLexicalized: true, hamLexicalizedReplacement: "هماهنگ" }
  },
  ...[
    "هماره", "همان", "هماورد", "هماهنگ", "همایش", "همباز", "همتا",
    "همچنان", "همچنین", "همچو", "همچون", "همدل", "همدم", "همدیگر",
    "همراه", "همزن", "همسان", "همسایه", "همسر", "همشهری", "همشیره",
    "همکار", "همکرد", "همکف", "همگن", "همگون", "همو", "هموار",
    "همواره", "هموند", "همیدون", "همین"
  ].map((form) => ({
    form,
    sourceId: "academy-orthography-1401",
    features: { hamLexicalized: true }
  }))
]);

const hamLexicon = createLexicon({ sources, entries });

module.exports = {
  hamLexicon
};
