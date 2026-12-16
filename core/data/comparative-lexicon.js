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

// The exceptions below are explicitly listed in the 1401 edition, page 40.
const entries = Object.freeze([
  ...[
    ["به", "بهتر"],
    ["کم", "کمتر"],
    ["مه", "مهتر"],
    ["بیش", "بیشتر"],
    ["که", "کهتر"]
  ].map(([form, comparativeReplacement]) => ({
    form,
    sourceId: "academy-orthography-1401",
    features: { comparativeReplacement }
  })),
  {
    form: "کلان",
    sourceId: "academy-orthography-1401",
    features: { comparativeAmbiguous: true }
  }
]);

const comparativeLexicon = createLexicon({ sources, entries });

module.exports = {
  comparativeLexicon
};
