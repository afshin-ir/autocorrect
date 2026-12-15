"use strict";

function finalHeClass(word, context = {}) {
  if (typeof context.finalHeClass === "function") {
    const value = context.finalHeClass(word);
    if (value === "silent" || value === "pronounced" || value === "ambiguous") return value;
  }
  const lexicon = context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return null;
  const values = new Set(lexicon.lookup(word)
    .map((entry) => entry.features && entry.features.finalHe)
    .filter((value) => value === "silent" || value === "pronounced" || value === "ambiguous"));
  return values.size === 1 ? [...values][0] : null;
}

function isPronouncedHe(word, context = {}) {
  return finalHeClass(word, context) === "pronounced";
}

function isSilentHe(word, context = {}) {
  return finalHeClass(word, context) === "silent";
}

function sourceForFinalHe(word, context = {}, fallback = null) {
  const lexicon = context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return fallback;
  const entries = lexicon.lookup(word);
  if (entries.some((entry) => entry.sourceId === "tihu-persian-pronunciation-dictionary")) {
    return Object.freeze({
      title: "دستور خط فارسی (ویراست جدید)؛ همراه با دادهٔ تلفظ Tihu",
      publisher: "فرهنگستان زبان و ادب فارسی؛ Tihu NLP",
      locator: "تشخیص هاء پایانی با دادهٔ آوایی Tihu",
      url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
      pronunciationSource: Object.freeze({
        title: "Tihu Persia Dictionary",
        publisher: "Tihu NLP",
        license: "GPL-3.0-or-later",
        url: "https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict"
      })
    });
  }
  return fallback;
}

module.exports = { finalHeClass, isPronouncedHe, isSilentHe, sourceForFinalHe };
