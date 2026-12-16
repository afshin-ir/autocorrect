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
  {
    form: "خانه",
    sourceId: "academy-orthography-1404",
    features: { finalHe: "silent" }
  },
  {
    form: "خسته",
    sourceId: "academy-orthography-1404",
    features: { finalHe: "silent" }
  },
  {
    form: "گره",
    sourceId: "academy-orthography-1404",
    features: { finalHe: "pronounced" }
  }
]);

const indefiniteYaLexicon = createLexicon({ sources, entries });

module.exports = {
  indefiniteYaLexicon
};
