"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { copulaAttachmentRule } = require("../core/rules/copula-attachment.js");
const { suffixGiyRule } = require("../core/rules/suffix-giy.js");
const { fixedCompoundsRule, CORRECTIONS } = require("../core/rules/fixed-compounds.js");
const { prefixBiRules } = require("../core/rules/prefix-bi.js");
const { prefixHamRules } = require("../core/rules/prefix-ham.js");
const { compoundSyntaxRule } = require("../core/rules/compound-syntax.js");
const { compoundConnectivesRule } = require("../core/rules/compound-connectives.js");
const { compoundFormsRule } = require("../core/rules/compound-forms.js");
const { numberWritingRule } = require("../core/rules/number-writing.js");
const { bookApprovedSpellingsRule } = require("../core/rules/book-approved-spellings.js");
const { doubleWawRule } = require("../core/rules/double-waw.js");
const { indefiniteYaAfterHehRule, indefiniteYaAmbiguousRule } = require("../core/rules/indefinite-ya.js");
const { pluralHaRules } = require("../core/rules/plural-ha.js");
const { suffixComparativeRules } = require("../core/rules/suffix-comparative.js");
const { verbalSuffixRule } = require("../core/rules/verbal-suffix.js");
const { miHalfSpaceRule } = require("../core/rules/halfspace-mi.js");
const { comparativeLexicon } = require("../core/data/comparative-lexicon.js");
const { finalHeLexicon } = require("../core/data/final-he-lexicon.js");
const { indefiniteYaLexicon } = require("../core/data/indefinite-ya-lexicon.js");
const { pluralHaLexicon } = require("../core/data/plural-ha-lexicon.js");
const { prefixBiLexicon } = require("../core/data/prefix-bi-lexicon.js");
const { hamLexicon } = require("../core/data/prefix-ham-lexicon.js");

const BOOK_TITLE = "دستور خطّ فارسی (ویراست دوم)";

test("all active book-based rules identify the second edition and expose no unverified legacy PDF URL", () => {
  const rules = [
    copulaAttachmentRule,
    suffixGiyRule,
    fixedCompoundsRule,
    ...prefixBiRules,
    ...prefixHamRules,
    compoundSyntaxRule,
    compoundConnectivesRule,
    compoundFormsRule,
    numberWritingRule,
    bookApprovedSpellingsRule,
    doubleWawRule,
    indefiniteYaAfterHehRule,
    indefiniteYaAmbiguousRule,
    ...pluralHaRules,
    ...suffixComparativeRules,
    verbalSuffixRule,
    miHalfSpaceRule
  ];

  for (const rule of rules) {
    assert.equal(rule.source.title.startsWith(BOOK_TITLE), true, rule.id);
    assert.equal(rule.source.url, undefined, rule.id);
  }

  for (const correction of CORRECTIONS) {
    assert.equal(correction.source.title, BOOK_TITLE, correction.trigger);
    assert.equal(correction.source.url, undefined, correction.trigger);
  }
});


test("prefix lexicons cite the second-edition pages they encode", () => {
  for (const lexicon of [prefixBiLexicon, hamLexicon]) {
    const [source] = lexicon.sources();
    assert.equal(source.title, BOOK_TITLE);
    assert.equal(source.version, "۱۴۰۴");
    assert.equal(source.url, null);
    assert.equal(source.attribution, "فرهنگستان زبان و ادب فارسی");
    assert.equal(source.id, "academy-orthography-1404");
  }
});


test("comparative lexicon cites the second-edition exception list", () => {
  const [source] = comparativeLexicon.sources();
  assert.equal(source.id, "academy-orthography-1404");
  assert.equal(source.title, BOOK_TITLE);
  assert.equal(source.version, "۱۴۰۴");
  assert.equal(source.url, null);
});


test("remaining page-specific lexicons cite the verified second-edition source", () => {
  const lexicons = [
    [finalHeLexicon, "academy-orthography-1404"],
    [indefiniteYaLexicon, "academy-orthography-1404"],
    [pluralHaLexicon, "academy-orthography-1404"]
  ];
  for (const [lexicon, expectedId] of lexicons) {
    const source = lexicon.sources().find((item) => item.id === expectedId);
    assert.ok(source);
    assert.equal(source.title, BOOK_TITLE);
    assert.equal(source.version, "۱۴۰۴");
    assert.equal(source.url, null);
  }
});
