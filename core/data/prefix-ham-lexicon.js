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
  ...["اتاق", "بازی", "پایه", "قدم", "گروه", "نسل", "نگاشت", "مخرج", "وطن"].map((form) => ({
    form,
    sourceId: "academy-orthography-1404",
    features: { hamPrefixRequired: true }
  })),
  {
    form: "آهنگ",
    sourceId: "academy-orthography-1404",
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
    sourceId: "academy-orthography-1404",
    features: { hamLexicalized: true }
  }))
]);

const hamLexicon = createLexicon({ sources, entries });

module.exports = {
  hamLexicon
};
