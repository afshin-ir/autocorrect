"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parseLexiconSourceEntry } = require("../core/lexicon-source-parser.js");

test("splits top-level slash alternatives and preserves their source separator", () => {
  const parsed = parseLexiconSourceEntry("آب‌آلویی / آب‌آلوئی");
  assert.deepEqual(parsed.segments.map((item) => item.text), ["آب‌آلویی", "آب‌آلوئی"]);
  assert.deepEqual(parsed.separators, [" / "]);
  assert.equal(parsed.structure, "multiple-segments");
});

test("splits spaced hyphen and Persian comma alternatives", () => {
  const parsed = parseLexiconSourceEntry("آب‌پاش - آبپاش، آب‌پوش");
  assert.deepEqual(parsed.segments.map((item) => item.text), ["آب‌پاش", "آبپاش", "آب‌پوش"]);
  assert.deepEqual(parsed.separators, [" - ", "،"]);
});

test("does not split separators inside parenthetical explanations", () => {
  const parsed = parseLexiconSourceEntry("ابن (حسین‌بن‌علی / حسین‌ابن‌علی؛ حبیب‌بن‌مظاهر)");
  assert.equal(parsed.segments.length, 1);
  assert.equal(parsed.segments[0].text, "ابن (حسین‌بن‌علی / حسین‌ابن‌علی؛ حبیب‌بن‌مظاهر)");
  assert.deepEqual(parsed.segments[0].parenthetical.map((item) => item.text), [
    "حسین‌بن‌علی / حسین‌ابن‌علی؛ حبیب‌بن‌مظاهر"
  ]);
});

test("preserves parenthetical semantic notes without guessing that they are variants", () => {
  const parsed = parseLexiconSourceEntry("آبدندان، آب‌دندان (نوعی گلابی)");
  assert.deepEqual(parsed.segments.map((item) => item.text), [
    "آبدندان",
    "آب‌دندان (نوعی گلابی)"
  ]);
  assert.equal(parsed.segments[1].parenthetical[0].text, "نوعی گلابی");
});

test("preserves optional-letter notation as source text", () => {
  const parsed = parseLexiconSourceEntry("آب‌آزما(ی)");
  assert.equal(parsed.segments[0].text, "آب‌آزما(ی)");
  assert.equal(parsed.segments[0].parenthetical[0].text, "ی");
});

test("marks unbalanced parentheses instead of silently repairing them", () => {
  assert.equal(parseLexiconSourceEntry("واژه (توضیح").balancedParentheses, false);
  assert.equal(parseLexiconSourceEntry("واژه) توضیح").balancedParentheses, false);
});

test("rejects empty or non-string source entries", () => {
  assert.throws(() => parseLexiconSourceEntry(""), TypeError);
  assert.throws(() => parseLexiconSourceEntry(null), TypeError);
});

test("detects mismatched Persian and Latin parenthesis types", () => {
  const parsed = parseLexiconSourceEntry("واژه (توضیح） / صورت");
  assert.equal(parsed.balancedParentheses, false);
  assert.ok(parsed.issues.some((issue) => issue.code === "mismatched-parenthesis"));
  assert.deepEqual(parsed.separators, []);
});

test("does not split separators inside quoted text", () => {
  const parsed = parseLexiconSourceEntry('واژه «الف / ب» / صورت');
  assert.deepEqual(parsed.segments.map((item) => item.text), [
    "واژه «الف / ب»",
    "صورت"
  ]);
  assert.deepEqual(parsed.separators, [" / "]);
});

test("reports empty segments without silently discarding them", () => {
  const parsed = parseLexiconSourceEntry("آمریکایی / آمریکائی،");
  assert.deepEqual(parsed.segments.map((item) => item.text), [
    "آمریکایی",
    "آمریکائی",
    ""
  ]);
  assert.ok(parsed.issues.some((issue) => issue.code === "empty-segment"));
});

test("reports unmatched closing quotations", () => {
  const parsed = parseLexiconSourceEntry("واژه» / صورت");
  assert.ok(parsed.issues.some((issue) => issue.code === "unmatched-closing-quotation"));
});

test("preserves affix-style hyphen notation and flags ambiguous empty pieces", () => {
  const parsed = parseLexiconSourceEntry("- تر، - ترین (بزرگ‌تر، بزرگ‌ترین)");
  assert.deepEqual(parsed.segments.map((item) => item.text), [
    "- تر",
    "- ترین (بزرگ‌تر، بزرگ‌ترین)"
  ]);
  assert.equal(parsed.segments.at(-1).parenthetical[0].text, "بزرگ‌تر، بزرگ‌ترین");
  assert.ok(!parsed.issues.some((issue) => issue.code === "empty-segment"));
});

test("keeps a nested parenthetical explanation together", () => {
  const parsed = parseLexiconSourceEntry("واژه (توضیح (داخلی) پایانی) / صورت");
  assert.equal(parsed.balancedParentheses, true);
  assert.equal(parsed.segments[0].parenthetical[0].text, "توضیح (داخلی) پایانی");
  assert.deepEqual(parsed.separators, [" / "]);
});

test("preserves source-defined meaning for slash, comma, and spaced hyphen", () => {
  const parsed = parseLexiconSourceEntry("صورت الف / صورت ب، صورت ج - صورت د");
  assert.deepEqual(parsed.separatorConventions, [
    { separator: " / ", convention: "equal-preference-if-spelling-alternatives" },
    { separator: "،", convention: "first-preferred-if-spelling-alternatives" },
    { separator: " - ", convention: "rule-based-first-frequency-second-if-spelling-alternatives" }
  ]);
});

test("does not assign source semantics to unverified separator punctuation", () => {
  const parsed = parseLexiconSourceEntry("صورت الف؛ صورت ب, صورت ج");
  assert.deepEqual(parsed.separatorConventions, [
    { separator: "؛", convention: "unclassified" },
    { separator: ",", convention: "unclassified" }
  ]);
});
