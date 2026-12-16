"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createLexicon } = require("../core/lexicon.js");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { copulaAttachmentRule } = require("../core/rules/copula-attachment.js");
const { experimentalLexicon } = require("../core/data/experimental-lexicon.js");
const { knownWords } = require("../core/data/known-words.js");

const source = {
  id: "test-orthography",
  title: "Test orthography lexicon",
  license: "Test data authored for this test suite",
  url: null
};
const lexicon = createLexicon({
  sources: [source],
  entries: [
    { form: "خانه", sourceId: source.id, features: { finalHe: "silent" } },
    { form: "خسته", sourceId: source.id, features: { finalHe: "silent" } },
    { form: "گره", sourceId: source.id, features: { finalHe: "pronounced" } },
    { form: "کوه", sourceId: source.id, features: { finalHe: "pronounced" } },
    { form: "کتاب", sourceId: source.id },
    { form: "برادر", sourceId: source.id },
    { form: "پاک", sourceId: source.id },
    { form: "خشنود", sourceId: source.id },
    { form: "پا", sourceId: source.id },
    { form: "عمو", sourceId: source.id },
    { form: "دانشجو", sourceId: source.id },
    { form: "رادیو", sourceId: source.id },
    { form: "رهرو", sourceId: source.id },
    { form: "دانا", sourceId: source.id },
    { form: "تیزپی", sourceId: source.id },
    { form: "کشتی", sourceId: source.id },
    { form: "ایران", sourceId: source.id },
    { form: "ایرانی", sourceId: source.id },
    { form: "روزه", sourceId: source.id, features: { finalHe: "ambiguous" } }
  ]
});

function run(inputText, options = {}) {
  return analyzeText(inputText, {
    registry: createRuleRegistry([copulaAttachmentRule]),
    mode: options.mode || "review",
    settings: { [copulaAttachmentRule.id]: options.enabled !== false },
    context: {
      lexicon: options.lexicon || lexicon,
      isVerbForm: options.isVerbForm,
    }
  });
}

test("unifies the current verbal-suffix and indefinite-ya adapters", () => {
  const input = "خسته ام؛ خانه ای؛ ایرانی اند";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "خسته‌ام؛ خانه‌ای؛ ایرانی‌اند");
  assert.deepEqual(new Set(result.diagnostics.map((item) => item.ruleId)), new Set([copulaAttachmentRule.id]));
});

test("handles possessive and object suffixes after known consonant-final words", () => {
  const input = "کتاب اش و برادر ام";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "کتابش و برادرم");
  assert.equal(result.diagnostics.length, 2);
});


test("matches the Academy's explicit suffix-table forms for exceptional final vowels and hamzas", () => {
  const input = [
    "تو ام", "تو ایم", "مترو اید", "رهرو ای",
    "دانشجو ای", "دانشجو ایم", "دانشجو اید", "دانشجو اند",
    "رادیو ام", "رادیو ات", "رادیو اش", "رادیو مان", "رادیو تان", "رادیو شان",
    "طوبی ام", "طوبی ایم", "طوبی اید", "طوبی اند", "طوبی ای",
    "طوبی ات", "طوبی اش", "طوبی مان", "طوبی تان", "طوبی شان",
    "خلأ ام", "خلأ ای", "خلأ ایم", "خلأ اید", "خلأ اند",
    "خلأ ات", "خلأ اش", "خلأ مان", "خلأ تان", "خلأ شان",
    "جزء ام", "جزء ای", "جزء ایم", "جزء اید",
    "جزء ات", "جزء اش", "جزء مان", "جزء تان", "جزء شان"
  ].join("؛ ");
  const expected = [
    "توام", "توایم", "مترواید", "رهروی",
    "دانشجویی", "دانشجویم", "دانشجویید", "دانشجویند",
    "رادیوام", "رادیوات", "رادیواش", "رادیومان", "رادیوتان", "رادیو شان",
    "طوبایم", "طوباییم", "طوبایید", "طوبایند", "طوبایی",
    "طوبایت", "طوبایش", "طوبایمان", "طوبایتان", "طوبایشان",
    "خلأم", "خلأی", "خلأیم", "خلأید", "خلأند",
    "خلأت", "خلأش", "خلأمان", "خلأتان", "خلأ شان",
    "جزئم", "جزئی", "جزئیم", "جزئید",
    "جزئت", "جزئش", "جزئمان", "جزئتان", "جزء شان"
  ].join("؛ ");
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), expected);
  assert.equal(result.diagnostics.length, 43);
  assert.equal(result.diagnostics.filter((item) => item.severity === "suggestion").length, 3);
  assert.ok(result.diagnostics.filter((item) => item.severity === "suggestion").every((item) => item.autoFix === null));
  assert.ok(result.diagnostics.filter((item) => item.severity !== "suggestion").every((item) => item.autoFix?.policy === "safe-only"));
});

test("covers the remaining explicit forms in the Academy's copula table", () => {
  const input = [
    "تو اند",
    "رهرو ام", "رهرو یم", "رهرو ید", "رهرو اند",
    "دانا ام", "دانا ای", "دانا ایم", "دانا اید", "دانا اند",
    "تیزپی ام", "تیزپی ای", "تیزپی ایم", "تیزپی اید",
    "کشتی ای",
    "ایرانی ام", "ایرانی ای", "ایرانی ایم", "ایرانی اید", "ایرانی اند"
  ].join("؛ ");
  const expected = [
    "تواند",
    "رهروم", "رهرویم", "رهروید", "رهروند",
    "دانایم", "دانایی", "داناییم", "دانایید", "دانایند",
    "تیزپی‌ام", "تیزپی‌ای", "تیزپی‌ایم", "تیزپی‌اید",
    "کشتی‌ای",
    "ایرانی‌ام", "ایرانی‌ای", "ایرانی‌ایم", "ایرانی‌اید", "ایرانی‌اند"
  ].join("؛ ");
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), expected);
  assert.equal(result.diagnostics.length, 20);
});

test("matches the exact joined possessive forms for توجّه and سعی", () => {
  const input = [
    "توجّه ام", "توجّه ات", "توجّه اش", "توجّه مان", "توجّه تان", "توجّه شان",
    "سعی ام", "سعی ات", "سعی اش", "سعی مان", "سعی تان", "سعی شان"
  ].join("؛ ");
  const expected = [
    "توجّهم", "توجّهت", "توجّهش", "توجّهمان", "توجّهتان", "توجّهشان",
    "سعیم", "سعیت", "سعیش", "سعیمان", "سعیتان", "سعیشان"
  ].join("؛ ");
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), expected);
  assert.equal(result.diagnostics.length, 12);
});

test("keeps the رهروشان table form as a non-automatic ambiguity", () => {
  const result = run("رهرو شان");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].severity, "suggestion");
  assert.equal(result.diagnostics[0].autoFix, null);
  assert.deepEqual(result.diagnostics[0].replacements, ["رهروشان"]);
  assert.equal(result.fixes.length, 0);
});

test("does not choose between the book's accepted alternatives in suffix tables", () => {
  const input = [
    "تو ای", "تویی", "تو است", "توست",
    "دانا است", "داناست", "دانشجو است", "دانشجوست", "رهرو است",
    "جزء اند", "جزئند", "جزءاند"
  ].join("؛ ");
  const result = run(input);
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves the Academy's already joined and spaced table examples", () => {
  const input = [
    "خشنودم", "خشنودی", "خشنود است", "خشنودیم", "خشنودید", "خشنودند",
    "پاکم", "پاکی", "پاک است", "پاکیم", "پاکید", "پاک‌اند",
    "رهروم", "رهروی", "رهرو است", "رهرویم", "رهروید", "رهروند",
    "دانا است", "داناست", "دانایم", "دانایی", "داناییم", "دانایید", "دانایند",
    "دانشجو است", "دانشجوست", "دانشجویی", "دانشجویم", "دانشجویید", "دانشجویند",
    "توام", "توایم", "تواند", "مترواید"
  ].join("؛ ");
  const result = run(input);
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves all printed examples in the book's hamza table", () => {
  const input = "تأسّف تأسیس تأکید تألّف تألیف تأمّل تأمین تأنّی تأنیث تأویل تأیید تفأّل تلألؤ توأم خلأ رأس رأفت رأی سبأ شأن مأثور مأجور مأخذ مأخوذ مأذون مأکول مألوف مأمن مأمور مأنوس مأوا مأیوس مبدأ متأثّر متأخّر متأأذّی متأسّف متألّم متأمّل متأهّل متلألئ مستأصل ملأ ملجأ منشأ نبأ یأس قرآن لآلی مآل مرآت مآخذ مآثر منشآت مآب مآرب رؤسا رؤیا رؤیت سؤال فؤاد لؤلؤ لؤم مؤاخات مؤاخذه مؤالفت مؤانست مؤتلف مؤتلفه مؤتمن مؤثّر مؤخّره مؤدّب مؤدّی مؤذّن مؤسّس مؤسّسه مؤکّد مؤلّف مؤلّفه مؤمن مؤنّث مؤوّل مؤیّد ائتلاف ارائه اسائه استثنائات استثنائی اسرائیل القائات اورلئان ایدئالیسم برائت بئاتریس بئر پروتئین پرومتئوس پنگوئن تبرئه تخطئه تئاتر تئودور تئوری توطئه جبرئیل جرئت جزئی خائف خائن دائم دنائت دوئل ذائب ذائقه رافائل رئالیست رئالیسم رئوس رئوف رئیس زائد زائده زائو زئوس ژوئن ژئوفیزیک ساموئل سائل سوئز سوئی سئانس سئول سوئد سیئه سیئات شائبه شائول شئون صائب صائن عزرائیل فائق فائو فئودال قائد قائم قائنات قرائت قرائات کافئین کاکائو کائوچو کدئین کلئوپاترا کوکائین لائم لائوس لوئی لئام لئیم لئون مائده مائو مائوئیست مرئوس مرئی مسائل مسئله مسئول مشمئز مشئوم مصائب مطمئن میکائیل ناپلئون نامرئی نشئه نشئت نوئل نئاندرتال نئون ونزوئلا ویدئو هروئین هیئت استثناء اشقیاء اشیاء اعداء اعضاء امضاء املاء انبیاء انشاء اولیاء ایماء بُطء بطیء جزء جزاء سوء شیء علماء فیء ماء وضوء".split(" ").join("؛ ");
  const result = run(input);
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves every printed example in the Academy's yeh table", () => {
  const input = [
    "برادری", "کتابی", "رهروی", "خانه‌ای", "گرهی",
    "تیزپی‌ای", "کشتی‌ای", "رادیویی", "دانایی", "دانشجویی",
    "طوبایی", "خلأی", "جزئی"
  ].join("؛ ");
  const result = run(input);
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("uses the licensed Hazm word list for common consonant-final stems", () => {
  assert.equal(knownWords.has("کتاب"), true);
  assert.equal(knownWords.has("برادر"), true);
  const input = "کتاب اش و برادر ام";
  const result = run(input, { lexicon: createLexicon() });
  assert.equal(applyFixes(input, result.fixes), "کتابش و برادرم");
  assert.equal(result.diagnostics.length, 2);
});

test("uses the mediating yeh after alef and attaches a separately typed yeh", () => {
  const input = "پا ام و پا یم و عمو یش";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "پایم و پایم و عمویش");
  assert.equal(result.diagnostics.length, 3);
});

test("uses the joining-letter distinction for the suffix «اند»", () => {
  const input = "پاک اند و خشنود اند";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "پاک‌اند و خشنودند");
});

test("does not mistake the copula «است» for an attached suffix", () => {
  const input = "خسته است و شده‌است";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "خسته است و شده است");
  assert.equal(result.diagnostics.length, 1);
});


test("distinguishes a verb followed by vocative «ای» from a lexical noun", () => {
  const input = "گفتی ای دوست؛ کشتی ای در دریا دیدم";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "گفتی ای دوست؛ کشتی‌ای در دریا دیدم");
  assert.equal(result.diagnostics.length, 1);
});

test("uses the pronounced-heh form and leaves ambiguous words unchanged", () => {
  const input = "گره ای و کوه ام و روزه ای";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "گرهی و کوه ام و روزه ای");
  assert.equal(result.diagnostics.length, 1);
});


test("uses Tihu final-heh classifications and preserves their source attribution", () => {
  const input = "توجیه ای، گروه ای، فرمانده ای";
  const result = run(input, { lexicon: experimentalLexicon });
  assert.equal(applyFixes(input, result.fixes), "توجیهی، گروهی، فرماندهی");
  assert.equal(result.diagnostics.length, 3);
  assert.ok(result.diagnostics.every((item) =>
    item.source.pronunciationSource &&
    item.source.pronunciationSource.license === "GPL-3.0-or-later"
  ));
});

test("does not infer a final-heh class for an unknown word", () => {
  assert.equal(run("کلبه ای").diagnostics.length, 0);
});

test("corrects the known indefinite-y variants after silent heh", () => {
  const input = "خانه یی، خانه ئی، خانه ایی، خانه‌ایی";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "خانه‌ای، خانه‌ای، خانه‌ای، خانه‌ای");
  assert.equal(result.diagnostics.length, 4);
});


test("keeps optional hamza-mediated forms as non-automatic suggestions", () => {
  const result = run("دانشجوئی و سوئی");
  const suggestions = result.diagnostics;
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].severity, "suggestion");
  assert.equal(suggestions[0].autoFix, null);
  assert.deepEqual(suggestions[0].replacements, ["دانشجویی"]);
  assert.equal(result.fixes.length, 0);
});

test("keeps the ambiguous «شان» after a consonant as a suggestion", () => {
  const result = run("کتاب شان");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].severity, "suggestion");
  assert.equal(result.diagnostics[0].autoFix, null);
  assert.equal(result.fixes.length, 0);
});

test("does not change vocative «ای» after a consonant or «ای کاش»", () => {
  const input = "گفت ای خدا؛ ای کاش خانه ای می‌خرید";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "گفت ای خدا؛ ای کاش خانه‌ای می‌خرید");
});

test("does not join suffixes to function words, verb forms or unknown stems", () => {
  const input = "این ام، گفت ام، کلبه ام، قژقژ ام";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not apply spoken-register suffixes outside the rulebook", () => {
  const result = run("کتاب شون", {
    isSpokenAt: () => true,
    isSpokenWord: () => true
  });
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves punctuation, repeated matches and exact UTF-16 offsets", () => {
  const input = "😀 (خسته ام)، سپس خانه ای!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "😀 (خسته‌ام)، سپس خانه‌ای!");
  for (const diagnostic of result.diagnostics) {
    assert.equal(input.slice(diagnostic.start, diagnostic.end), diagnostic.text);
  }
});

test("reports the Academy source and keeps automatic fixes within safe-only policy", () => {
  const result = run("خانه ای");
  assert.equal(result.diagnostics[0].source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(result.diagnostics[0].source.url, undefined);
  assert.match(result.diagnostics[0].source.locator, /ص ۴۷/u);
  assert.equal(result.diagnostics[0].autoFix.policy, "safe-only");
});

test("uses the corrected printed-page locators for all three Academy tables", () => {
  const copula = run("خسته ام").diagnostics[0];
  const possessive = run("کتاب اش").diagnostics[0];
  const indefinite = run("خانه ای").diagnostics[0];
  assert.match(copula.source.locator, /ص ۴۳–۴۴/u);
  assert.match(possessive.source.locator, /ص ۴۵–۴۶/u);
  assert.match(indefinite.source.locator, /ص ۴۷/u);
});

test("attributes mediating yeh to the correct Academy table", () => {
  const possessive = run("عمو یم").diagnostics[0];
  const copula = run("دانشجو ییم").diagnostics[0];
  const indefinite = run("رادیو یی").diagnostics[0];
  assert.match(possessive.source.locator, /ص ۴۵–۴۶/u);
  assert.match(copula.source.locator, /ص ۴۳–۴۴/u);
  assert.match(indefinite.source.locator, /ص ۴۷/u);
});

test("respects rule settings and does not mutate the source text", () => {
  const input = "خانه ای";
  assert.equal(run(input, { enabled: false }).diagnostics.length, 0);
  assert.equal(input, "خانه ای");
});
