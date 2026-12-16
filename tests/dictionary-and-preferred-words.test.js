"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const dictionary = JSON.parse(readFileSync(join(root, "dictionary.json"), "utf8"));
const bookSpellings = JSON.parse(readFileSync(join(root, "data", "book-approved-spellings.json"), "utf8"));

test("the independent typo bank remains available", () => {
  assert.ok(Array.isArray(dictionary.rules));
  assert.equal(dictionary.rules.length, 1041);
  assert.ok(dictionary.rules.every((item) =>
    item && typeof item.trigger === "string" && typeof item.replace === "string"
  ));
});

test("keeps the four explicit hamza misspellings from the Academy's page 43 footnote", () => {
  const byTrigger = new Map(dictionary.rules.map((item) => [item.trigger, item.replace]));
  for (const [wrong, right] of [
    ["رییس", "رئیس"],
    ["ارایه", "ارائه"],
    ["جزیی", "جزئی"],
    ["قرایت", "قرائت"]
  ]) {
    assert.equal(byTrigger.get(wrong), right);
  }
  assert.equal(byTrigger.has("قرائت"), false);
});

test("does not auto-rewrite spellings explicitly accepted by the second edition", () => {
  const triggers = new Set(dictionary.rules.map((item) => item.trigger));
  for (const accepted of [
    "افریقا", "امریکا", "پیش‌خوان", "توفان", "طوفان", "حلیم",
    "رطیل", "شاقول", "توس", "طوس", "تهماسب", "طهماسب",
    "تهمورث", "طهمورث", "توام", "داود", "تاق", "طراز", "تاس", "طایر", "اطریش", "ایطالیا", "طهران"
  ]) {
    assert.equal(triggers.has(accepted), false, accepted);
  }
});

test("preserves the silent waw and treats the short-yeh mark as distinct from hamza", () => {
  const byTrigger = new Map(dictionary.rules.map((item) => [item.trigger, item.replace]));
  assert.equal(byTrigger.get("هٔ"), "ۀ");
  for (const word of ["خوان", "خواهر", "خویش"]) {
    assert.equal(byTrigger.has(word), false, word);
  }
});

test("the typo bank never rewrites a book-approved form, proper name, or ambiguous entry", () => {
  const properForms = new Set(bookSpellings.proper_names.flatMap((entry) => entry.forms));
  const generalByForm = new Map();
  for (const entry of bookSpellings.general) {
    for (const form of entry.forms) {
      if (!generalByForm.has(form)) generalByForm.set(form, []);
      generalByForm.get(form).push(entry);
    }
  }
  const lexicalNoteExceptions = new Set(["طپیدن", "غلطیدن"]);
  const unsafe = dictionary.rules.filter((rule) => {
    if (properForms.has(rule.trigger)) return true;
    const matches = generalByForm.get(rule.trigger) || [];
    if (matches.some((entry) => entry.preferred.length !== 1)) return true;
    if (matches.some((entry) => entry.note) && !lexicalNoteExceptions.has(rule.trigger)) return true;
    if (matches.some((entry) =>
      entry.preferred.includes(rule.trigger) && rule.replace !== rule.trigger
    )) return true;
    return new Set(matches.map((entry) => entry.preferred[0])).size > 1;
  });
  assert.deepEqual(unsafe, []);
});

test("retired orthographic and second-edition word lists are not shipped", () => {
  assert.equal(existsSync(join(root, "preferred-words.json")), false);
  assert.equal(existsSync(join(root, "book-variants.json")), false);
  const background = readFileSync(join(root, "background.js"), "utf8");
  const options = readFileSync(join(root, "options.js"), "utf8");
  assert.doesNotMatch(background, /preferred-words\.json|book-variants\.json/);
  assert.doesNotMatch(options, /preferred-words\.json|book-variants\.json/);
});
