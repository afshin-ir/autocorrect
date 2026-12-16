"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    id: "academy-orthography-1401",
    title: "دستور خط فارسی (ویراست جدید)",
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
  }
]);

const indefiniteYaLexicon = createLexicon({ sources, entries });

module.exports = {
  indefiniteYaLexicon
};
