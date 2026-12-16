const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const dictionary = JSON.parse(readFileSync(join(root, "dictionary.json"), "utf8"));
const bookVariants = JSON.parse(readFileSync(join(root, "book-variants.json"), "utf8"));
const preferredData = JSON.parse(readFileSync(join(root, "preferred-words.json"), "utf8"));
const contentSource = readFileSync(join(root, "content.js"), "utf8");
const backgroundSource = readFileSync(join(root, "background.js"), "utf8");

function sourceBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "missing source marker: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing end marker: " + endMarker);
  return source.slice(start, end);
}

function mockFetch(path) {
  const files = {
    "dictionary.json": dictionary,
    "book-variants.json": bookVariants
  };
  const data = files[path];
  return Promise.resolve({
    ok: Boolean(data),
    json: () => Promise.resolve(data)
  });
}

function createDefaultLoader(fetchImplementation = mockFetch) {
  const loaderSource = sourceBetween(
    backgroundSource,
    "function removeExcludedDefaultRules(rules) {",
    "\nfunction sanitizeChanges"
  );
  return new Function(
    "browser",
    "fetch",
    "let defaultRulesPromise;\n" + loaderSource + "\nreturn loadDefaultRules;"
  )(
    { runtime: { getURL: (path) => path } },
    fetchImplementation
  );
}

function createDictionaryMatcher(rawRules) {
  const normalizer = sourceBetween(
    contentSource,
    "  function normalizeRules(value) {",
    "\n  function isWordCharacter"
  );
  const wordCharacter = sourceBetween(
    contentSource,
    "  function isWordCharacter(char) {",
    "\n  function findMatch"
  );
  const matcher = sourceBetween(
    contentSource,
    "  function findMatch(text) {",
    "\n  function formatComparative"
  );
  const generated = [
    "let rules = [];",
    normalizer,
    wordCharacter,
    matcher,
    "rules = normalizeRules(rawRules);",
    "return { rules, findMatch };"
  ].join("\n");
  return new Function("rawRules", generated)(rawRules);
}

function createPreferredMatcher(words, overrides = {}, disabled = []) {
  const functions = sourceBetween(
    contentSource,
    "  function normalizePreferredKey(value) {",
    "\n  function findCorrection"
  );
  const generated = [
    "let preferredWords = new Map();",
    "let preferredWordMaxLength = 0;",
    "let preferredWordsReady = false;",
    "let preferredWordsEnabled = true;",
    "let preferredWordSource = words;",
    "let preferredWordOverrides = overrides;",
    "let preferredWordDisabled = new Set(disabled);",
    "let preferredSettingsReady = true;",
    'const halfSpaceSettings = { bi: true };',
    'const biPrefixWords = ["تردید", "توجه", "حاصل", "حساب", "حوصله", "جهت", "قرار"];',
    functions,
    "rebuildPreferredWordIndex();",
    "return { normalizePreferredKey, findPreferredWordMatch };"
  ].join("\n");
  return new Function("words", "overrides", "disabled", generated)(words, overrides, disabled);
}

test("default loader merges both banks and adds the built-in spelling", async () => {
  const rules = await createDefaultLoader()();
  assert.equal(rules.length, 1175);
  assert.ok(rules.some((rule) => rule.trigger === "برّسی" && rule.replace === "بررسی"));
  assert.equal(new Set(rules.map((rule) => rule.trigger)).size, rules.length);
});

test("default loader excludes the three explicitly excluded pairs", async () => {
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({
      rules: [
        { trigger: "ایدئال", replace: "ایده‌آل" },
        { trigger: "خطا", replace: "ختا" },
        { trigger: "برسی", replace: "بررسی" },
        { trigger: "درست", replace: "صحیح" }
      ]
    })
  });
  const rules = await createDefaultLoader(fakeFetch)();
  assert.deepEqual(rules, [
    { trigger: "درست", replace: "صحیح" },
    { trigger: "برّسی", replace: "بررسی" }
  ]);
});

test("all default dictionary triggers are recognized by the production matcher", async () => {
  const defaults = await createDefaultLoader()();
  const { findMatch } = createDictionaryMatcher(defaults);
  for (const rule of defaults) {
    const match = findMatch(rule.trigger);
    assert.ok(match, "expected a match for: " + rule.trigger);
    assert.equal(match.rule.trigger, rule.trigger);
    assert.equal(match.rule.replace, rule.replace);
    assert.equal(match.start, 0);
  }
});

test("dictionary matcher respects word boundaries", () => {
  const { findMatch } = createDictionaryMatcher([
    { trigger: "آروق", replace: "آروغ" },
    { trigger: "غلط", replace: "درست" }
  ]);
  assert.equal(findMatch("آروق")?.rule.replace, "آروغ");
  assert.equal(findMatch("اینآروق"), null);
  assert.equal(findMatch("این غلط")?.start, 4);
});

test("dictionary matcher gives longer triggers precedence", () => {
  const { findMatch } = createDictionaryMatcher([
    { trigger: "بار", replace: "بارِ درست" },
    { trigger: "یک بار", replace: "یک‌بار" }
  ]);
  assert.equal(findMatch("یک بار")?.rule.trigger, "یک بار");
});

test("preferred-word normalization ignores diacritics, spaces and ZWNJ", () => {
  const matcher = createPreferredMatcher([]);
  assert.equal(
    matcher.normalizePreferredKey("آبِ آلبالو"),
    matcher.normalizePreferredKey("آب‌آلبالو")
  );
});

test("preferred-word matcher corrects an unambiguous spacing variant", () => {
  const matcher = createPreferredMatcher(preferredData.words);
  assert.deepEqual(matcher.findPreferredWordMatch("آبخوان دار"), {
    start: 0,
    end: "آبخوان دار".length,
    replace: "آبخوان‌دار"
  });
});

test("preferred-word matcher skips ambiguous normalized entries", () => {
  const matcher = createPreferredMatcher(preferredData.words);
  assert.equal(matcher.findPreferredWordMatch("آبرو"), null);
  assert.equal(matcher.findPreferredWordMatch("آب‌رو"), null);
});

test("preferred-word matcher honors disabled entries", () => {
  const matcher = createPreferredMatcher(preferredData.words, {}, ["آبخوان‌دار"]);
  assert.equal(matcher.findPreferredWordMatch("آبخوان دار"), null);
});

test("preferred-word variants are not part of the automatic correction path", () => {
  const functionSource = sourceBetween(
    contentSource,
    "  function findCorrection(text) {",
    "\n  function isDelimiter"
  );
  const findCorrection = new Function(
    "findMatch",
    "findPreferredWordMatch",
    "findHalfSpaceMatch",
    functionSource + "\nreturn findCorrection;"
  )(
    () => null,
    () => ({ start: 0, end: 11, replace: "آبخوان‌دار" }),
    () => null
  );
  assert.equal(findCorrection("آبخوان دار"), null);
});

test("preferred-word matcher honors a user override", () => {
  const matcher = createPreferredMatcher(
    preferredData.words,
    { "آبخوان‌دار": "آبخوان دار" }
  );
  assert.equal(matcher.findPreferredWordMatch("آبخوان‌دار")?.replace, "آبخوان دار");
});
