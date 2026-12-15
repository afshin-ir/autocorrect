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
  },
  {
    id: "academy-orthographic-dictionary",
    title: "فرهنگ املایی خط فارسی بر اساس دستور خط فارسی",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://afshin-ir.github.io/emla/dictionary.html",
    version: "۱۳۹۲",
    attribution: "علی‌اشرف صادقی و زهرا زندی‌مقدم؛ فرهنگستان زبان و ادب فارسی. فرادادهٔ واژه‌نامهٔ دیجیتال Emla منشأ داده را «فرهنگ املایی خط فارسی، ۱۳۹۲» اعلام می‌کند."
  },
  {
    id: "legacy-project-rule",
    title: "رفتار پیشین افزونهٔ دستورخط",
    license: "Original project rule data",
    url: null,
    attribution: "قواعد و استثناهای ثبت‌شده در content.js؛ برای ردیابی سازگاری"
  }
]);

const entries = Object.freeze([
  // The 1401 revised Academy orthography explicitly lists unvowelled مهتر and کهتر.
  ...[
    ["مه", "مهتر", "مهترین"],
    ["که", "کهتر", "کهترین"]
  ].map(([form, comparativeReplacement, superlativeReplacement]) => ({
    form,
    sourceId: "academy-orthography-1401",
    features: { comparativeReplacement, superlativeReplacement }
  })),
  ...["مهترین", "کهترین"].map((form) => ({
    form,
    sourceId: "academy-orthography-1401",
    features: { attachedSuperlativeException: true }
  })),
  ...[
    ["به", "بهتر", "بهترین"],
    ["بیش", "بیشتر", "بیشترین"],
    ["کم", "کمتر", "کمترین"],
    ["مِه", "مِهتر", "مِهترین"],
    ["کِه", "کِهتر", "کِهترین"]
  ].map(([form, comparativeReplacement, superlativeReplacement]) => ({
    form,
    sourceId: "academy-orthographic-dictionary",
    features: { comparativeReplacement, superlativeReplacement }
  })),
  {
    form: "کلان",
    sourceId: "academy-orthography-1401",
    features: { comparativeAmbiguous: true }
  },
  ...["بهترین", "بیشترین", "کمترین", "مِهترین", "کِهترین"].map((form) => ({
    form,
    sourceId: "academy-orthographic-dictionary",
    features: { attachedSuperlativeException: true }
  })),
  {
    form: "نسترین",
    sourceId: "legacy-project-rule",
    features: { attachedSuperlativeException: true }
  }
]);

const comparativeLexicon = createLexicon({ sources, entries });

module.exports = {
  comparativeLexicon
};
