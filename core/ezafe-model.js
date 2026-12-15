"use strict";

/*
 * Ezafe feature extraction and logistic scoring, adapted from Vajban 1.24.0:
 * packages/textlint-rule-preset-farhangestan/src/util/ezafe-model.ts
 * and scripts/ezafe-model/features.py
 *
 * Upstream commit: 9c40ace8a4a21fbabf018c7bb49790b491c9ccba
 * Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
 * License: PolyForm Noncommercial 1.0.0.
 * Required Notice and license URL: licenses/vajban/LICENSE
 *
 * Upstream model weights and Hazm POS data are bundled as separate data files.
 * The raw blog/forum corpus is not included in this repository.
 */

const DEFAULT_VERBS = require("./data/hazm-verbs.json");
const DEFAULT_MODEL = require("./data/ezafe-model.json");
const DEFAULT_POS_DATA = require("./data/ezafe-pos.json");

function buildPosTags(tags) {
  const result = Object.create(null);
  for (const [tag, words] of Object.entries(tags || {})) {
    for (const word of words.split(" ")) result[word] = tag;
  }
  return result;
}

const DEFAULT_POS_TAGS = buildPosTags(DEFAULT_POS_DATA.tags);

const ZWNJ = "\u200c";
const HAMZA_ABOVE = "\u0654";
const MARKS = /[\u064b-\u0653\u0655-\u065f\u0670]/g;
const TOKEN = new RegExp(
  "[ء-غف-ئً-ٰٟٱ-ۓەۀیکگپچژ" + ZWNJ + "]+|[0-9۰-۹]+|[A-Za-z]+|\\S",
  "gu"
);
const WORD = new RegExp("^[ء-غف-يٱ-ۓەیکگپچژ" + ZWNJ + "]+$");

const NOT_EZAFE = new Set([
  "بلکه", "که", "چه", "آنچه", "هرچه", "چنانچه", "اگرچه", "گرچه", "همیشه",
  "البته", "دوباره", "همواره", "هماره", "یکباره", "وگرنه", "نه", "ناگه",
  "همانا", "زیراکه", "چنانکه", "آنکه", "اینکه", "یه", "چیه", "کیه",
  "اینگونه", "این‌گونه", "آنگونه", "آن‌گونه", "همین‌گونه", "همان‌گونه",
  "همینگونه", "همانگونه", "هرگونه", "هیچ‌گونه", "هیچگونه", "چگونه",
  "بدین‌گونه", "بدینگونه", "سه", "یازده", "دوازده", "سیزده", "چهارده",
  "پانزده", "شانزده", "هفده", "هجده", "هیجده", "نوزده"
]);

const PRONOUNCED_HE = new Set([
  "به", "مه", "ده", "ره", "شه", "که", "گره", "زره", "بزه", "فربه",
  "توجه", "متوجه", "منزه", "مشتبه", "مشبه", "تنبه", "متنبه", "فرمانده",
  "بازده", "سپهبد", "وجه", "شبه"
]);

const PRONOUNCED_HE_WORDS = new Set([
  "فرمانده", "بازده", "گره", "زره", "بزه", "فربه", "توجه", "متوجه",
  "مواجه", "مشابه", "متشابه", "مرفه", "منزه", "مشتبه", "تنبه", "متنبه",
  "وجه", "فقیه", "سفیه", "شبیه", "کریه", "وجیه", "نزیه", "تنبیه",
  "تشبیه", "توجیه", "تنزیه", "موجه", "ابله", "مکروه", "کوه", "گروه",
  "شکوه", "انبوه", "اندوه", "ستوه", "فقه", "واله", "سپه", "نستوه",
  "نبیه", "سیه"
]);

const SPOKEN_STEMS = new Set([
  "گ", "ر", "د", "ش", "تون", "خوا", "دون", "خون", "مون", "رسون",
  "ذار", "زار", "آ", "یا", "گیر", "کن", "زن", "بین", "خور", "دو",
  "پوش", "بر", "گرد", "شکن", "کش", "سوز", "ترس", "پرس", "فهم",
  "ریز", "خند", "شین", "پلک", "گرد‌ون", "چرخون"
]);
const SPOKEN_PERSON = ["یم", "ین", "ید", "ند", "م", "ی", "ه", "ن", "د"];
const SPOKEN_BARE = new Set([
  "داره", "نداره", "دارن", "ندارن", "دارین", "باشه", "نباشه", "باشن",
  "باشین", "بشه", "نشه", "بشن", "بره", "نره", "کنه", "شه", "گه",
  "تونه", "هستن", "نیستن", "هستین", "نیستین", "هس", "نیس", "میشه",
  "نمیشه"
]);

function normalize(text) {
  return String(text)
    .replace(/ي/g, "ی")
    .replace(/ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(MARKS, "");
}

function tokenize(text) {
  const re = new RegExp(TOKEN.source, "gu");
  const out = [];
  let match;
  while ((match = re.exec(text)) !== null) {
    out.push({ text: match[0], start: match.index, end: match.index + match[0].length });
  }
  return out;
}

function plain(token) {
  if (token.endsWith("ه" + HAMZA_ABOVE)) return token.slice(0, -1);
  if (token.endsWith("ۀ")) return token.slice(0, -1) + "ه";
  return token;
}

function isWord(token) {
  return WORD.test(token);
}

function endsWithSilentHe(word) {
  if (!word.endsWith("ه") || word.length < 2 ||
      PRONOUNCED_HE.has(word) || PRONOUNCED_HE_WORDS.has(word)) return false;
  return !"اآ".includes(word[word.length - 2]) && !word.endsWith("پژوه");
}

function makeTagger(options) {
  const pos = options.posTags || DEFAULT_POS_TAGS;
  const past = new Set(options.pastVerbs || DEFAULT_VERBS.past);
  const present = new Set(options.presentVerbs || DEFAULT_VERBS.present);
  const pastEnd = ["یم", "ید", "ند", "م", "ی", ""];
  const presentEnd = ["یم", "ید", "ند", "م", "ی", "د"];

  function isVerb(word) {
    if (["است", "نیست", "هست", "بود", "باشد", "شد", "کرد"].includes(word)) return true;
    for (const prefix of ["نمی" + ZWNJ, "می" + ZWNJ, "نمی", "می", "ب", "ن", ""]) {
      if (!word.startsWith(prefix)) continue;
      const rest = word.slice(prefix.length);
      if (rest.length < 2) continue;
      if (prefix && presentEnd.some(end =>
        rest.endsWith(end) && present.has(rest.slice(0, rest.length - end.length)))) return true;
      if (["", "ن", "نمی" + ZWNJ, "می" + ZWNJ, "نمی", "می"].includes(prefix) &&
          pastEnd.some(end => rest !== end && rest.endsWith(end) &&
            past.has(rest.slice(0, rest.length - end.length)))) return true;
    }
    return false;
  }

  function tag(word) {
    if (word.startsWith("<")) return word;
    if (isVerb(word)) return "V";
    if (word.endsWith("ه") && past.has(word.slice(0, -1))) return "PART";
    if (pos[word]) return pos[word];
    if (word.includes(ZWNJ) && ["ها", "های", "هایی"].includes(word.split(ZWNJ).pop())) return "PL";
    return "UNK";
  }

  function spokenVerb(word) {
    if (SPOKEN_BARE.has(word)) return true;
    for (const prefix of ["نمی" + ZWNJ, "می" + ZWNJ, "نمی", "می"]) {
      if (!word.startsWith(prefix)) continue;
      const rest = word.slice(prefix.length);
      for (const ending of [...SPOKEN_PERSON, ""]) {
        if (!(rest.length > ending.length && rest.endsWith(ending))) continue;
        const stem = rest.slice(0, rest.length - ending.length);
        if (present.has(stem) || SPOKEN_STEMS.has(stem) ||
            present.has("آ" + stem) || past.has(stem) ||
            (stem.slice(0, 1) === "ا" &&
              (SPOKEN_STEMS.has("آ" + stem.slice(1)) || present.has("آ" + stem.slice(1))))) return true;
      }
      return false;
    }
    for (const prefix of ["ب", "ن"]) {
      if (!(word.startsWith(prefix) && word.length > 3)) continue;
      const rest = word.slice(1);
      for (const ending of ["ه", "ن", "ین"]) {
        const stem = rest.slice(0, -ending.length);
        if (rest.length > ending.length + 1 && rest.endsWith(ending) &&
            (present.has(stem) || SPOKEN_STEMS.has(stem))) return true;
      }
    }
    return word.endsWith("ین") && past.has(word.slice(0, -2));
  }

  function tag2(word) {
    const current = tag(word);
    if (current !== "UNK") return current;
    if (word.endsWith("ن") && past.has(word.slice(0, -1))) return "INF";
    if (spokenVerb(word)) return "V";
    return current;
  }

  return { tag, tag2, isVerb, spokenVerb };
}

function normToken(token) {
  if (isWord(token)) return token;
  if (/^[0-9۰-۹]/.test(token)) return "<N>";
  if (/^[A-Za-z]/.test(token)) return "<L>";
  return "<P>";
}

function context(tokens, index, step, count) {
  const out = [];
  let cursor = index + step;
  while (out.length < count) {
    if (cursor < 0 || cursor >= tokens.length) {
      out.push("<S>");
      break;
    }
    const token = normToken(tokens[cursor]);
    out.push(token);
    if (token === "<P>") break;
    cursor += step;
  }
  while (out.length < count) out.push("<S>");
  return out;
}

function mark(tokens, index) {
  if (index < 0 || index >= tokens.length) return "<S>";
  return normToken(tokens[index]) === "<P>" ? tokens[index] : "-";
}

function extractFeatures(tokens, index, tagger) {
  const word = tokens[index];
  const [next1, next2] = context(tokens, index, 1, 2);
  const [prev1, prev2] = context(tokens, index, -1, 2);
  const tag = tagger.tag2;
  return [
    "b",
    "w0=" + word,
    "w0s=" + word.slice(-4),
    "w1=" + next1,
    "w2=" + next2,
    "m1=" + prev1,
    "m2=" + prev2,
    "w1p=" + next1.slice(0, 2),
    "w1s=" + next1.slice(-2),
    "w1s1=" + next1.slice(-1),
    "m1s=" + prev1.slice(-2),
    "w0w1=" + word + "|" + next1,
    "m1w0=" + prev1 + "|" + word,
    "w1w2=" + next1 + "|" + next2,
    "w0w1s=" + word + "|" + next1.slice(-2),
    "w0t=" + tag(word),
    "w1t=" + tag(next1),
    "w2t=" + tag(next2),
    "m1t=" + tag(prev1),
    "w1tw2t=" + tag(next1) + "|" + tag(next2),
    "m1tw1t=" + tag(prev1) + "|" + tag(next1),
    "w0w1t=" + word + "|" + tag(next1),
    "w1w2t=" + next1 + "|" + tag(next2),
    "m1w1=" + prev1 + "|" + next1,
    "w2P=" + mark(tokens, index + 2),
    "m1P=" + mark(tokens, index - 1),
    "w0w2t=" + word + "|" + tag(next2)
  ];
}

function foldTokens(raw) {
  const tokens = [];
  const info = [];
  for (let i = 0; i < raw.length; i++) {
    const token = normalize(raw[i].text);
    if (token.endsWith("ه" + ZWNJ + "ی") && token.length > 3) {
      tokens.push(token.slice(0, -2));
      info.push({ start: raw[i].start, end: raw[i].end, marked: true, word: raw[i].text });
    } else if (token.endsWith("ه") && i + 1 < raw.length &&
               normalize(raw[i + 1].text) === "ی") {
      tokens.push(token);
      info.push({ start: raw[i].start, end: raw[i + 1].end, marked: true, word: raw[i].text + raw[i + 1].text });
      i++;
    } else {
      const normalized = plain(token);
      tokens.push(normalized);
      info.push({ start: raw[i].start, end: raw[i].end, marked: normalized !== token, word: raw[i].text });
    }
  }
  return { tokens, info };
}

function sigmoid(value) {
  if (value >= 0) {
    const exp = Math.exp(-value);
    return 1 / (1 + exp);
  }
  const exp = Math.exp(value);
  return exp / (1 + exp);
}

function createEzafeModel(config = {}) {
  const weights = Object.prototype.hasOwnProperty.call(config, "weights")
    ? config.weights
    : (config.useDefaultModel === false ? null : DEFAULT_MODEL.weights);
  const calibration = config.calibration || DEFAULT_MODEL.calibration || { a: 1, b: 0 };
  const tagger = makeTagger(config);
  const notEzafe = config.notEzafe ? new Set(config.notEzafe) : NOT_EZAFE;

  function candidates(text, options = {}) {
    const raw = tokenize(text);
    const folded = foldTokens(raw);
    const includeMarked = Boolean(options.includeMarked);
    const result = [];

    folded.tokens.forEach((word, index) => {
      if (!endsWithSilentHe(word) || notEzafe.has(word) || word.slice(-2).includes(ZWNJ)) return;
      if (index + 1 >= folded.tokens.length || !isWord(folded.tokens[index + 1])) return;
      const info = folded.info[index];
      if (info.marked && !includeMarked) return;

      const features = extractFeatures(folded.tokens, index, tagger);
      let rawScore = 0;
      if (weights) {
        for (const feature of features) rawScore += Number(weights[feature] || 0);
      }
      const probability = weights
        ? sigmoid(Number(calibration.a ?? 1) * rawScore + Number(calibration.b ?? 0))
        : null;

      result.push({
        word: info.word,
        normalizedWord: word,
        start: info.start,
        end: info.end,
        marked: info.marked,
        features,
        rawScore,
        probability
      });
    });
    return result;
  }

  return Object.freeze({
    candidates,
    features(text, candidateIndex = 0) {
      const rows = candidates(text, { includeMarked: true });
      return rows[candidateIndex] ? rows[candidateIndex].features.slice() : null;
    },
    scoreContext(contextText) {
      const source = String(contextText).trim();
      const open = source.indexOf("[");
      const close = source.indexOf("]", open + 1);
      if (open < 0 || close < 0) return null;
      const before = source.slice(0, open).trim().split(" ").filter(Boolean);
      const candidate = source.slice(open + 1, close);
      const after = source.slice(close + 1).trim().split(" ").filter(Boolean);
      const tokens = [...before, candidate, ...after];
      const index = before.length;
      const features = extractFeatures(tokens, index, tagger);
      let rawScore = 0;
      if (weights) {
        for (const feature of features) rawScore += Number(weights[feature] || 0);
      }
      return {
        features,
        rawScore,
        probability: weights
          ? sigmoid(Number(calibration.a ?? 1) * rawScore + Number(calibration.b ?? 0))
          : null
      };
    },    scoreContext(contextText) {
      const tokens = String(contextText).trim().split(/\\s+/);
      const index = tokens.findIndex(token => token.startsWith("[") && token.endsWith("]"));
      if (index < 0) return null;
      tokens[index] = tokens[index].slice(1, -1);
      const features = extractFeatures(tokens, index, tagger);
      let rawScore = 0;
      if (weights) {
        for (const feature of features) rawScore += Number(weights[feature] || 0);
      }
      return {
        features,
        rawScore,
        probability: weights
          ? sigmoid(Number(calibration.a ?? 1) * rawScore + Number(calibration.b ?? 0))
          : null
      };
    },
    score(text, threshold = 0.5) {
      if (!weights) throw new Error("Ezafe model weights have not been supplied.");
      return candidates(text).filter(item => item.probability >= threshold);
    }
  });
}

module.exports = {
  createEzafeModel,
  normalize,
  tokenize,
  endsWithSilentHe,
  extractFeatures,
  NOT_EZAFE,
  PRONOUNCED_HE,
  PRONOUNCED_HE_WORDS
};
