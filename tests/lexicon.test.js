"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { createLexicon } = require("../core/lexicon.js");

const sources = [
  {
    id: "academy",
    title: "دستور خط فارسی",
    license: "Copyrighted reference; facts/rules independently encoded",
    url: "https://example.org/orthography",
    version: "۱۴۰۱"
  },
  {
    id: "editorial",
    title: "واژه‌نامهٔ تألیفی پروژه",
    license: "Original project data",
    url: null
  }
];

test("looks up exact NFC-normalized forms and preserves ZWNJ distinctions", () => {
  const lexicon = createLexicon({
    sources,
    entries: [
      { form: "خانه", sourceId: "academy", features: { finalHe: "silent" } },
      { form: "خانه‌", sourceId: "editorial", features: { trailingZwnj: true } }
    ]
  });
  assert.equal(lexicon.has("خانه"), true);
  assert.equal(lexicon.has("خانه‌"), true);
  assert.equal(lexicon.has("خانه "), false);
  assert.equal(lexicon.hasFeature("خانه", "finalHe", "silent"), true);
});

test("supports multiple sourced analyses for one spelling", () => {
  const lexicon = createLexicon({
    sources,
    entries: [
      { form: "شیر", lemma: "شیر", sourceId: "academy", features: { partOfSpeech: "noun" } },
      { form: "شیر", lemma: "شیر", sourceId: "editorial", features: { homograph: "animal" } }
    ]
  });
  assert.equal(lexicon.lookup("شیر").length, 2);
});

test("deduplicates identical entries from the same source", () => {
  const entry = { form: "کتاب", sourceId: "academy", features: { partOfSpeech: "noun" } };
  const lexicon = createLexicon({ sources, entries: [entry, entry] });
  assert.equal(lexicon.lookup("کتاب").length, 1);
});

test("requires explicit provenance and license metadata", () => {
  assert.throws(() => createLexicon({
    sources: [{ id: "x", title: "Source", license: "" }],
    entries: []
  }), /license/);
  assert.throws(() => createLexicon({
    sources: [{ id: "x", title: "Source", license: "MIT" }],
    entries: [{ form: "واژه", sourceId: "missing" }]
  }), /sourceId/);
});

test("rejects malformed entries and feature values", () => {
  assert.throws(() => createLexicon({
    sources,
    entries: [{ form: "واژه", sourceId: "academy", features: [] }]
  }), /features/);
  assert.throws(() => createLexicon({
    sources,
    entries: [{ form: "واژه", sourceId: "academy", features: { nested: {} } }]
  }), /scalar/);
  assert.throws(() => createLexicon({
    sources,
    entries: [{ form: "واژه", sourceId: "academy", features: { "bad-name": true } }]
  }), /feature names/);
});

test("rejects malformed source metadata and non-finite feature values", () => {
  assert.throws(() => createLexicon({
    sources: [{ id: "x", title: "Source", license: "MIT", version: {} }],
    entries: []
  }), /version/);
  assert.throws(() => createLexicon({
    sources,
    entries: [{ form: "واژه", sourceId: "academy", features: { score: Infinity } }]
  }), /finite scalar/);
});

test("returns immutable entries and source metadata", () => {
  const lexicon = createLexicon({
    sources,
    entries: [{ form: "خانه", sourceId: "academy", features: { finalHe: "silent" } }]
  });
  assert.ok(Object.isFrozen(lexicon.lookup("خانه")));
  assert.ok(Object.isFrozen(lexicon.lookup("خانه")[0]));
  assert.ok(Object.isFrozen(lexicon.lookup("خانه")[0].features));
  assert.ok(Object.isFrozen(lexicon.sources()));
  assert.throws(() => { lexicon.lookup("خانه")[0].lemma = "چیز"; }, TypeError);
});

test("returns stable ordering independent of input order", () => {
  const lexicon = createLexicon({
    sources,
    entries: [
      { form: "ب", sourceId: "editorial" },
      { form: "الف", sourceId: "academy" },
      { form: "الف", sourceId: "editorial" }
    ]
  });
  assert.ok(Object.isFrozen(lexicon.list()));
  assert.deepEqual(
    lexicon.list().map((entry) => [entry.form, entry.sourceId]),
    [["الف", "academy"], ["الف", "editorial"], ["ب", "editorial"]]
  );
});

test("does not mutate the caller's source or entry objects", () => {
  const entry = { form: "خانه", sourceId: "academy", features: { finalHe: "silent" } };
  const lexicon = createLexicon({ sources, entries: [entry] });
  entry.features.finalHe = "pronounced";
  assert.equal(lexicon.hasFeature("خانه", "finalHe", "silent"), true);
});

test("validates lookup input", () => {
  const lexicon = createLexicon({ sources, entries: [] });
  assert.throws(() => lexicon.has(""), /non-empty/);
  assert.throws(() => lexicon.lookup(null), /non-empty/);
});
