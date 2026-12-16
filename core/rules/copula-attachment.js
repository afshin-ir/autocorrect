"use strict";

/*
 * Adapted from Vajban 1.24.0:
 * packages/textlint-rule-preset-farhangestan/src/rules/copula-attachment.ts
 * Verb-form disambiguation is adapted from:
 * packages/textlint-rule-preset-farhangestan/src/rules/mi-prefix.ts
 * Upstream commit: 9c40ace8a4a21fbabf018c7bb49790b491c9ccba
 *
 * Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
 * Licensed under PolyForm Noncommercial 1.0.0.
 * See licenses/vajban/LICENSE and THIRD_PARTY_NOTICES.md.
 *
 * The adapter preserves the upstream rule's principal orthographic branches,
 * while using Dasturkhat's diagnostics contract and conservative injected
 * lexical knowledge. Spoken-register detection is deliberately opt-in.
 */

const { knownWords } = require("../data/known-words.js");
const hazmVerbs = require("../data/hazm-verbs.json");

const PRESENT_VERBS = new Set(hazmVerbs.present);
const PAST_VERBS = new Set(hazmVerbs.past);
const PRESENT_ENDINGS = ["یم", "ید", "ند", "م", "ی", "د"];
const PAST_ENDINGS = ["یم", "ید", "ند", "م", "ی", ""];
const BARE_PRESENT = new Set(["توان"]);

const ZWNJ = "\u200c";
const LETTER = /[\p{L}\p{M}]/u;
const TOKEN_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+) +(ایم|اید|اند|ام|ای|ید|ات|اش|مان|تان|شان)(?=$|[^\p{L}\p{M}\p{N}_])/gu;
const SEPARATE_MEDIATOR_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}]+[اوآ]) +(یم|یت|یش|یمان|یتان|یشان|یی|ییم|یید|یند)(?=$|[^\p{L}\p{M}\p{N}_])/gu;
const INDEFINITE_VARIANT_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}]+[هی])[ \u200c]+(?:یی|ئی|ایی|ائی)(?=$|[^\p{L}\p{M}\p{N}_])/gu;
const HAMZA_MEDIATOR_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}]+[اوآ])ئ(ی|یم|ید)(?=$|[^\p{L}\p{M}\p{N}_])/gu;
const ZWNJ_EST_PATTERN = /([\p{L}\p{M}])\u200c+است(?=$|[^\p{L}\p{M}\p{N}_])/gu;

const SOURCE_COPULA = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۳–۴۴، جدول «مجموعهٔ ام، ای، است، ایم، اید، اند»"
});
const SOURCE_POSSESSIVE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۵–۴۶، جدول «ضمایر ملکی و مفعولی»"
});
const SOURCE_INDEFINITE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۷، جدول «یای نکره و مصدری و نسبت»"
});
const SOURCE_TIHU_PRONUNCIATION = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)؛ همراه با دادهٔ تلفظ Tihu",
  publisher: "فرهنگستان زبان و ادب فارسی؛ Tihu NLP",
  locator: "ص ۴۷؛ تعیین ملفوظ یا غیرملفوظ بودن هاء پایانی با دادهٔ آوایی",
  pronunciationSource: Object.freeze({
    title: "Tihu Persia Dictionary",
    publisher: "Tihu NLP",
    license: "GPL-3.0-or-later",
    url: "https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict"
  })
});

const HAMZA_WORDS = new Set(["لوئی", "سوئی", "استثنائی", "اسرائیل", "میکائیل", "عزرائیل", "جبرئیل"]);
const FINAL_HAMZA = new Set([
  "استثنا", "اشقیا", "اشیا", "اعدا", "اعضا", "امضا", "املا", "انبیا", "انشا", "اولیا",
  "ایما", "جزا", "سو", "علما", "ما", "وضو", "سما", "اجزا", "ابتدا", "انتها", "اقتضا",
  "استغنا", "استیفا", "اغوا", "ابدا"
]);
const POSSESSIVE_PLURAL = new Set(["مان", "تان", "شان"]);
const FUNCTION_WORDS = new Set([
  "این", "آن", "او", "من", "تو", "ما", "شما", "از", "به", "با", "در", "بر", "تا",
  "یک", "هر", "چند", "هم", "نیز", "اگر", "مگر", "ولی", "اما", "پس", "چون"
]);
const LONG_VOWELS = new Set(["ا", "و", "ی", "آ"]);

const TABLE_SUFFIX_EXAMPLES = Object.freeze({
  "تو": Object.freeze({ "ام": "توام", "ایم": "توایم", "اند": "تواند" }),
  "مترو": Object.freeze({ "اید": "مترواید" }),
  "رهرو": Object.freeze({
    "ام": "رهروم", "ای": "رهروی", "ید": "رهروید", "اند": "رهروند",
    "ات": "رهروت", "اش": "رهروش", "مان": "رهرومان", "تان": "رهروتان", "شان": "رهروشان"
  }),
  "توجّه": Object.freeze({
    "ام": "توجّهم", "ات": "توجّهت", "اش": "توجّهش",
    "مان": "توجّهمان", "تان": "توجّهتان", "شان": "توجّهشان"
  }),
  "سعی": Object.freeze({
    "ام": "سعیم", "ات": "سعیت", "اش": "سعیش",
    "مان": "سعیمان", "تان": "سعیتان", "شان": "سعیشان"
  }),
  "دانا": Object.freeze({ "ای": "دانایی" }),
  "دانشجو": Object.freeze({ "ای": "دانشجویی", "ایم": "دانشجویم", "اید": "دانشجویید", "اند": "دانشجویند" }),
  "رادیو": Object.freeze({
    "ام": "رادیوام", "ات": "رادیوات", "اش": "رادیواش",
    "مان": "رادیومان", "تان": "رادیوتان", "شان": "رادیوشان"
  }),
  "طوبی": Object.freeze({
    "ام": "طوبایم", "ایم": "طوباییم", "اید": "طوبایید", "اند": "طوبایند",
    "ای": "طوبایی", "ات": "طوبایت", "اش": "طوبایش",
    "مان": "طوبایمان", "تان": "طوبایتان", "شان": "طوبایشان"
  }),
  "خلأ": Object.freeze({
    "ام": "خلأم", "ای": "خلأی", "ایم": "خلأیم", "اید": "خلأید", "اند": "خلأند",
    "ات": "خلأت", "اش": "خلأش", "مان": "خلأمان", "تان": "خلأتان", "شان": "خلأشان"
  }),
  "جزء": Object.freeze({
    "ام": "جزئم", "ای": "جزئی", "ایم": "جزئیم", "اید": "جزئید",
    "ات": "جزئت", "اش": "جزئش", "مان": "جزئمان", "تان": "جزئتان", "شان": "جزئشان"
  })
});

function isKnown(word, context) {
  if (typeof context.isKnown === "function" && context.isKnown(word)) return true;
  const lexicon = context.lexicon;
  if (lexicon && typeof lexicon.has === "function" &&
      (lexicon.has(word) || (word.endsWith("ی") && lexicon.has(word.slice(0, -1))))) {
    return true;
  }
  const compact = word.replace(/\u200c+/gu, "");
  const forms = [word, compact];
  if (word.endsWith("ی")) {
    forms.push(word.slice(0, -1), compact.endsWith("ی") ? compact.slice(0, -1) : compact);
  }
  return forms.some((form) => knownWords.has(form));
}

function isVerbForm(word) {
  const candidates = word.startsWith("ا") ? [word, "آ" + word.slice(1)] : [word];
  for (const form of candidates) {
    if (BARE_PRESENT.has(form)) return true;
    for (const ending of PRESENT_ENDINGS) {
      if (form.endsWith(ending) && PRESENT_VERBS.has(form.slice(0, -ending.length))) return true;
    }
    for (const ending of PAST_ENDINGS) {
      if (form.endsWith(ending) && PAST_VERBS.has(ending ? form.slice(0, -ending.length) : form)) return true;
    }
  }
  return false;
}

function finalHeClass(word, context) {
  if (typeof context.finalHeClass === "function") {
    const value = context.finalHeClass(word);
    if (value === "silent" || value === "pronounced") return value;
  }
  const lexicon = context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return null;
  const values = new Set(lexicon.lookup(word)
    .map((entry) => entry.features && entry.features.finalHe)
    .filter((value) => value === "silent" || value === "pronounced" || value === "ambiguous"));
  return values.size === 1 ? [...values][0] : null;
}

function isPronouncedHe(word, context) {
  const explicit = finalHeClass(word, context);
  if (explicit) return explicit === "pronounced";
  const before = word[word.length - 2];
  return LONG_VOWELS.has(before) || word.length <= 2;
}

function isNonJoining(character) {
  return "اآدذرزژو".includes(character);
}

function sourceOf(ending) {
  return ending === "ات" || ending === "اش" || POSSESSIVE_PLURAL.has(ending)
    ? SOURCE_POSSESSIVE
    : SOURCE_COPULA;
}

function mediatorSourceFor(ending) {
  if (ending === "یی") return SOURCE_INDEFINITE;
  if (["ییم", "یید", "یند"].includes(ending)) return SOURCE_COPULA;
  return SOURCE_POSSESSIVE;
}

function sourceFor(word, context, fallback) {
  const lexicon = context.lexicon;
  if (!lexicon || typeof lexicon.lookup !== "function") return fallback;
  const fromTihu = lexicon.lookup(word).some((entry) =>
    entry.sourceId === "tihu-persian-pronunciation-dictionary"
  );
  return fromTihu ? SOURCE_TIHU_PRONUNCIATION : fallback;
}

function makeDiagnostic(inputText, start, end, replacement, message, source, options = {}) {
  const text = inputText.slice(start, end);
  const diagnostic = {
    start,
    end,
    text,
    severity: options.severity || "error",
    message,
    replacements: [replacement],
    source
  };
  if (options.autoFix !== false) {
    diagnostic.autoFix = {
      replacement,
      policy: options.policy || "safe-only"
    };
  }
  return diagnostic;
}

function nextWord(inputText, end) {
  const rest = inputText.slice(end);
  const match = rest.match(/^\s+([\p{L}\p{M}]+)/u);
  return match ? match[1] : undefined;
}

function afterHeOrYeh(word, ending, next, context) {
  if (ending === "ای" && next === "کاش") return null;
  if (ending === "ای" && /^(آخه|اخه)$/u.test(word)) return null;
  if (word.endsWith("ه")) {
    const klass = finalHeClass(word, context);
    if (klass === "pronounced") return ending === "ای" ? word + "ی" : null;
    if (klass !== "silent") return null;
  } else if (ending === "ای" &&
      ((typeof context.isVerbForm === "function" && context.isVerbForm(word)) || isVerbForm(word)) &&
      !isKnown(word, context)) {
    return null;
  }
  return word + ZWNJ + ending;
}

function afterConsonant(word, ending, next, context) {
  if (!isKnown(word, context) || isVerbForm(word) ||
      (typeof context.isVerbForm === "function" && context.isVerbForm(word)) ||
      FUNCTION_WORDS.has(word)) return null;
  if (ending === "اند" && next !== undefined && !isKnown(next, context)) return null;
  if (ending === "اند") {
    return isNonJoining(word[word.length - 1]) ? word + "ند" : word + ZWNJ + "اند";
  }
  if (ending.startsWith("ا")) return word + ending.slice(1);
  return word + ending;
}

function afterAlef(word, ending, context) {
  if (!isKnown(word, context)) return null;
  return word + "ی" + ending.slice(1);
}

function pushFix(diagnostics, inputText, start, end, replacement, message, source, options) {
  if (inputText.slice(start, end) === replacement) return;
  diagnostics.push(makeDiagnostic(inputText, start, end, replacement, message, source, options));
}

const copulaAttachmentRule = Object.freeze({
  id: "fa.vajban.copula-attachment",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE_COPULA,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),

  analyze(inputText, context = {}) {
    const diagnostics = [];
    const suffixEnabled = context.settings?.["legacy.halfSpaceSuffixEnabled"] !== false;
    const yaEnabled = context.settings?.["legacy.yayeNakerahEnabled"] !== false;

    ZWNJ_EST_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(ZWNJ_EST_PATTERN)) {
      if (!suffixEnabled) continue;
      const start = match.index + 1;
      const end = match.index + match[0].length;
      pushFix(
        diagnostics, inputText, start, end, " است",
        "«است» با فاصلهٔ کامل از واژهٔ پیش از خود نوشته می‌شود، نه با نیم‌فاصله.",
        SOURCE_COPULA
      );
    }

    TOKEN_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(TOKEN_PATTERN)) {
      const word = match[2].replace(/\u200c+$/u, "");
      const ending = match[3];
      const start = match.index + match[1].length;
      const end = start + match[2].length + 1 + ending.length;
      const last = word[word.length - 1];
      const hasExplicitTableForm = Boolean(TABLE_SUFFIX_EXAMPLES[word]?.[ending]);
      const isYaScope = ending === "ای" && (last === "ه" || last === "ی") && !hasExplicitTableForm;
      if (isYaScope ? !yaEnabled : !suffixEnabled) continue;
      let replacement = TABLE_SUFFIX_EXAMPLES[word] && TABLE_SUFFIX_EXAMPLES[word][ending] || null;

      if (!replacement && (last === "ه" || last === "ی")) {
        replacement = afterHeOrYeh(word, ending, nextWord(inputText, end), context);
      } else if (!replacement && last === "ا") {
        if (ending !== "ای" && !POSSESSIVE_PLURAL.has(ending)) {
          replacement = afterAlef(word, ending, context);
        }
      } else if (!replacement && !"آوءأؤئ".includes(last) && ending !== "ای") {
        replacement = afterConsonant(word, ending, nextWord(inputText, end), context);
      }

      if (!replacement) continue;
      const fallbackSource = word.endsWith("ه") && ending === "ای"
        ? SOURCE_INDEFINITE
        : sourceOf(ending);
      const source = sourceFor(word, context, fallbackSource);
      const isAmbiguousShan = ending === "شان" && last !== "ه" && last !== "ی";
      pushFix(
        diagnostics, inputText, start, end, replacement,
        isAmbiguousShan
          ? "«شان» پس از صامت ممکن است با «شأن» اشتباه شود؛ صورت پیوسته پیشنهاد می‌شود."
          : "شناسه یا ضمیر پیوسته باید مطابق حرف پایانی واژه به آن متصل شود.",
        source,
        isAmbiguousShan ? { severity: "suggestion", autoFix: false } : undefined
      );
    }

    SEPARATE_MEDIATOR_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(SEPARATE_MEDIATOR_PATTERN)) {
      const word = match[2];
      if (!isKnown(word, context)) continue;
      const ending = match[3];
      if (ending === "یی" ? !yaEnabled : !suffixEnabled) continue;
      const start = match.index + match[1].length;
      const end = start + match[0].length - match[1].length;
      pushFix(
        diagnostics, inputText, start, end, word + ending,
        "«ی» میانجی و شناسهٔ پس از آن به واژهٔ پیشین می‌پیوندند.",
        mediatorSourceFor(ending)
      );
    }

    INDEFINITE_VARIANT_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(INDEFINITE_VARIANT_PATTERN)) {
      if (!yaEnabled) continue;
      const word = match[2];
      const start = match.index + match[1].length;
      const end = start + match[0].length - match[1].length;
      const klass = finalHeClass(word, context);
      if (word.endsWith("ه") && klass !== "silent") continue;
      pushFix(
        diagnostics, inputText, start, end, word + ZWNJ + "ای",
        "یای نکره پس از «ه» غیرملفوظ یا «ی» به صورت «ای» و با نیم‌فاصله نوشته می‌شود.",
        sourceFor(word, context, SOURCE_INDEFINITE)
      );
    }

    HAMZA_MEDIATOR_PATTERN.lastIndex = 0;
    for (const match of inputText.matchAll(HAMZA_MEDIATOR_PATTERN)) {
      if (!suffixEnabled) continue;
      const word = match[2];
      const ending = match[3];
      const full = word + "ئ" + ending;
      const start = match.index + match[1].length;
      const end = start + match[0].length - match[1].length;
      const replacement = word + "ی" + ending;
      if (HAMZA_WORDS.has(full) || FINAL_HAMZA.has(word) ||
          isKnown(word + "ء", context) ||
          (!isKnown(word, context) && !isKnown(replacement, context))) continue;
      pushFix(
        diagnostics, inputText, start, end, replacement,
        "برای یکدستی، صامت میانجی «ی» توصیه می‌شود؛ هر دو صورت در منبع پذیرفته شده‌اند.",
        SOURCE_INDEFINITE,
        { severity: "suggestion", autoFix: false }
      );
    }


    return diagnostics;
  }
});

module.exports = {
  copulaAttachmentRule,
  isKnown,
  finalHeClass
};
