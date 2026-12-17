"use strict";

/*
 * Shared final-heh classifier adapted for the Vajban-derived rule adapters.
 * Copyright (c) 2026 Navid Berahmand (https://berahmand.com).
 * Licensed under PolyForm Noncommercial 1.0.0; see licenses/vajban/LICENSE.
 */

const { knownWords } = require("./data/known-words.js");

// Closed pronounced-heh set adapted from Vajban 1.24.0 / غلط ننویسیم.
const PRONOUNCED_HE_WORDS = new Set([
  "به", "مه", "ده", "ره", "شه", "که", "گره", "زره", "بزه", "فربه", "توجه", "متوجه",
  "منزه", "مشتبه", "مشبه", "تنبه", "متنبه", "فرمانده", "بازده", "سپهبد", "وجه", "شبه",
  "مشابه", "متشابه", "مواجه", "مرفه", "فقیه", "سفیه", "شبیه", "کریه", "وجیه", "نزیه",
  "تنبیه", "تشبیه", "توجیه", "تنزیه", "موجه", "ابله", "مکروه", "کوه", "گروه", "شکوه",
  "انبوه", "اندوه", "ستوه", "فقه", "واله", "سپه"
]);

function finalHeClass(word, context = {}, options = {}) {
  if (typeof context.finalHeClass === "function") {
    const value = context.finalHeClass(word);
    if (value === "silent" || value === "pronounced" || value === "ambiguous") return value;
  }
  const lexicon = context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return null;
  const values = new Set(lexicon.lookup(word)
    .map((entry) => entry.features && entry.features.finalHe)
    .filter((value) => value === "silent" || value === "pronounced" || value === "ambiguous"));
  if (values.size === 1) return [...values][0];
  if (values.size > 1) return null;
  if (PRONOUNCED_HE_WORDS.has(word)) return "pronounced";
  if (word.length >= 3 && word.endsWith("اه") && knownWords.has(word)) return "pronounced";
  if (options.allowKnownSilentFallback && word.endsWith("ه") && word.length >= 2 && knownWords.has(word)) {
    const before = word[word.length - 2];
    if (!"اویآ".includes(before)) return "silent";
  }
  return null;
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