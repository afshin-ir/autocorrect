const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { analyzeExperimentalRule } = require("../core/experimental-engine.js");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");

function isWordCharacter(char) {
  return Boolean(char && /[\p{L}\p{N}_]/u.test(char));
}

function formatComparative(stem, suffix) {
  const cleanStem = stem.replace(/\u200c+$/u, "");
  const finalLetter = [...cleanStem].pop() || "";
  const nonJoining = new Set(["ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و"]);
  return cleanStem + (nonJoining.has(finalLetter) ? "" : "\u200c") + suffix;
}

function findEngineRuleCorrection(text, ruleId) {
  const result = analyzeExperimentalRule(text, ruleId, { mode: "typing" });
  const candidates = result.fixes.filter((fix) => fix.end === text.length);
  if (candidates.length !== 1) return null;
  const fix = candidates[0];
  return { start: fix.start, end: fix.end, replace: fix.replacement };
}

const constantsStart = source.indexOf("  const halfSpaceSettings =");
const constantsEnd = source.indexOf("  browser.runtime.sendMessage", constantsStart);
const matcherStart = source.indexOf("  function findHalfSpaceMatch(text) {");
const matcherEnd = source.indexOf("\n  function findCorrection(text) {", matcherStart);

assert.notEqual(constantsStart, -1, "half-space rule data must exist");
assert.notEqual(constantsEnd, -1, "half-space rule data must have a clear boundary");
assert.notEqual(matcherStart, -1, "findHalfSpaceMatch must exist");
assert.notEqual(matcherEnd, -1, "findHalfSpaceMatch must have a clear end boundary");

const ruleData = source.slice(constantsStart, constantsEnd);
const helpers = [isWordCharacter.toString(), formatComparative.toString(), findEngineRuleCorrection.toString()].join("\n");
const matcher = source.slice(matcherStart, matcherEnd);

function createMatcher(overrides = {}) {
  const settings = {
    mi: true, ha: true, suffix: true, bi: true,
    comparative: true, ham: true, indefiniteYa: true,
    fixedCompounds: true, ...overrides
  };
  const generated = [
    ruleData,
    "Object.assign(halfSpaceSettings, settings);",
    helpers,
    matcher,
    "return findHalfSpaceMatch;"
  ].join("\n");
  return new Function("settings", "analyzeExperimentalRule", generated)(settings, analyzeExperimentalRule);
}

const cases = [
  ["mi / spaced form", "می روم", "می‌روم", { mi: true }],
  ["mi / negative form", "نمی نویسم", "نمی‌نویسم", { mi: true }],
  ["mi / already canonical", "می‌روم", null, { mi: true }],
  ["plural ha", "کتاب ها", "کتاب‌ها", { ha: true }],
  ["plural ha / attached form", "کتابها", "کتاب‌ها", { ha: true }],
  ["plural ha / pronoun suffix", "کتاب هایمان", "کتاب‌هایمان", { ha: true }],
  ["plural ha / exception", "تنها ها", null, { ha: true }],
  ["bi / spaced form", "بی توجه", "بی‌توجه", { bi: true }],
  ["bi / known joined form", "بیتوجه", "بی‌توجه", { bi: true }],
  ["bi / lexical exception", "بی دل", "بیدل", { bi: true }],
  ["bi / preposition", "بی هیچ", null, { bi: true }],
  ["comparative / spaced form", "بزرگ تر", "بزرگ‌تر", { comparative: true }],
  ["comparative / non-joining final letter", "زیبا تر", "زیباتر", { comparative: true }],
  ["comparative / lexical exception", "بیش تر", "بیشتر", { comparative: true }],
  ["comparative / ambiguous stem", "کلان تر", null, { comparative: true }],
  ["superlative / spaced form", "زیبا ترین", "زیباترین", { comparative: true }],
  ["superlative / unlisted form", "به ترین", "به‌ترین", { comparative: true }],
  ["superlative / attached form", "بهترین", null, { comparative: true }],
  ["superlative / lexicalized most form", "بیشترین", null, { comparative: true }],
  ["superlative / lexicalized least form", "کمترین", null, { comparative: true }],
  ["superlative / proper name guard", "نسترین", null, { comparative: true }],
  ["ham / spaced compound", "هم بازی", "هم‌بازی", { ham: true }],
  ["ham / attached compound", "همبازی", "هم‌بازی", { ham: true }],
  ["ham / lexical exception", "همراه", null, { ham: true }],
  ["indefinite ya / silent heh", "خانه ای", "خانه‌ای", { indefiniteYa: true }],
  ["indefinite ya / spoken heh", "گره ای", "گرهی", { indefiniteYa: true }],
  ["indefinite ya / non-heh ending", "کتاب ای", null, { indefiniteYa: true }],
  ["indefinite ya / exact lexical correction", "خانه گی", "خانگی", { indefiniteYa: true }],
  ["verbal suffix / spaced form", "رفته ام", "رفته‌ام", { suffix: true }],
  ["verbal suffix / indefinite ya handled by its own rule", "رفته ای", "رفته‌ای", { indefiniteYa: true, suffix: false }],
  ["verbal suffix / already canonical", "رفته‌ام", null, { suffix: true }],
  ["fixed compound / spaced form", "این طور", "این‌طور", { fixedCompounds: true }],
  ["fixed compound / attached form", "اینطور", "این‌طور", { fixedCompounds: true }],
  ["fixed compound / lexicalized form", "هر کدام", "هرکدام", { fixedCompounds: true }],
  ["productive suffix / joining final letter", "مهمان کننده", "مهمان‌کننده", { fixedCompounds: true }],
  ["productive suffix / non-joining final letter", "دلسرد کننده", "دلسردکننده", { fixedCompounds: true }],
  ["productive suffix / already canonical", "مهمان‌کننده", null, { fixedCompounds: true }]
];

for (const [label, typed, expected, enabled] of cases) {
  test(label, () => {
    const match = createMatcher(enabled)(typed);
    assert.equal(match?.replace ?? null, expected);
    if (match) {
      assert.equal(match.start, 0);
      assert.equal(match.end, typed.length);
    }
  });
}

const disabledCases = [
  ["mi", "می روم", { mi: false }],
  ["ha", "کتاب ها", { ha: false }],
  ["bi", "بی توجه", { bi: false }],
  ["comparative", "بزرگ تر", { comparative: false }],
  ["ham", "هم بازی", { ham: false }],
  ["indefinite ya lexical correction", "خانه گی", { indefiniteYa: false }],
  ["indefinite ya / ambiguous verbal-looking form", "رفته ای", { indefiniteYa: false, suffix: true }],
  ["verbal suffix", "رفته ام", { suffix: false }],
  ["fixed compounds", "این طور", { fixedCompounds: false }]
];

for (const [label, typed, settings] of disabledCases) {
  test("respects disabled setting: " + label, () => {
    assert.equal(createMatcher(settings)(typed), null);
  });
}

test("corrects a match after a word boundary", () => {
  assert.equal(createMatcher()("کتابخانه ها")?.replace ?? null, "کتابخانه‌ها");
});

test("preserves text before the matched word", () => {
  const typed = "این کتاب ها";
  const match = createMatcher()(typed);
  assert.deepEqual(match, {
    start: 4,
    end: typed.length,
    replace: "کتاب‌ها"
  });
});
