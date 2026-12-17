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

// The exceptions below are explicitly listed in the second edition, printed page 41.
const entries = Object.freeze([
  ...[
    ["به", "بهتر"],
    ["کم", "کمتر"],
    ["مه", "مهتر"],
    ["بیش", "بیشتر"],
    ["که", "کهتر"]
  ].map(([form, comparativeReplacement]) => ({
    form,
    sourceId: "academy-orthography-1404",
    features: { comparativeReplacement }
  })),
  {
    form: "کلان",
    sourceId: "academy-orthography-1404",
    features: { comparativeAmbiguous: true }
  }
]);

const comparativeLexicon = createLexicon({ sources, entries });

module.exports = {
  comparativeLexicon
};
