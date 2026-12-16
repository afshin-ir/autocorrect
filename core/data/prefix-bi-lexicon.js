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
  ...["تردید", "توجه", "حاصل", "حساب", "حوصله", "جهت"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { biPrefix: true, biPrefixReason: "explicit-example" }
  })),
  ...["جا", "چاره", "خود", "داد", "دل", "راه", "زار", "عار", "کار", "نوا", "هوش", "هوده", "گانه"].map((form) => ({
    form, sourceId: "academy-orthography-1404",
    features: { biLexicalized: true, biLexicalizedReason: "explicit-exception" }
  })),
  {
    form: "هیچ", sourceId: "academy-orthography-1404",
    features: { biPreposition: true, biPrepositionReason: "explicit-prepositional-example" }
  },
  {
    form: "قرار", sourceId: "academy-orthography-1404",
    features: { biPrefix: true, biPrefixReason: "explicit-example" }
  }
]);

const prefixBiLexicon = createLexicon({ sources, entries });

module.exports = {
  prefixBiLexicon
};
