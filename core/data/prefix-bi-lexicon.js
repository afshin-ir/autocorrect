"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1401",
    title: "دستور خط فارسی (ویرایش جدید)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
    version: "۱۴۰۱",
    attribution: "فرهنگستان زبان و ادب فارسی؛ بخش فاصله‌گذاری «بی»، صفحهٔ چاپی ۳۹"
  },
  {
    id: "legacy-project-rule",
    title: "رفتار پیشین افزونهٔ دستورخط",
    license: "Original project rule data",
    url: null,
    attribution: "فهرست biPrefixWords در content.js؛ برای سازگاری و ردیابی رفتار قبلی"
  }
]);

const entries = Object.freeze([
  ...["تردید", "توجه", "حاصل", "حساب", "حوصله", "جهت"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { biPrefix: true, biPrefixReason: "explicit-example" }
  })),
  ...["جا", "چاره", "خود", "داد", "دل", "راه", "زار", "عار", "کار", "نوا", "هوش", "هوده", "گانه"].map((form) => ({
    form, sourceId: "academy-orthography-1401",
    features: { biLexicalized: true, biLexicalizedReason: "explicit-exception" }
  })),
  {
    form: "هیچ", sourceId: "academy-orthography-1401",
    features: { biPreposition: true, biPrepositionReason: "explicit-prepositional-example" }
  },
  {
    form: "قرار", sourceId: "legacy-project-rule",
    features: { biPrefix: true, biPrefixReason: "legacy-compatibility" }
  }
]);

const prefixBiLexicon = createLexicon({ sources, entries });

module.exports = {
  prefixBiLexicon
};
