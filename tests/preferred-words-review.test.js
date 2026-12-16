"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createPreferredWordIndex,
  findPreferredWordDiagnostics
} = require("../core/preferred-words.js");
const {
  analyzeExperimentalText,
  createPreferredWordIndex: createBundledPreferredWordIndex
} = require("../core/experimental-engine.js");
const { mapLegacyRuleSettings } = require("../core/settings-policy.js");

test("suggests the preferred spacing form without authorizing an automatic fix", () => {
  const index = createPreferredWordIndex({ words: ["آبخوان‌دار"] });
  const input = "این آبخوان دار است.";
  const diagnostics = findPreferredWordDiagnostics(input, index);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].start, 4);
  assert.equal(diagnostics[0].end, 4 + "آبخوان دار".length);
  assert.equal(diagnostics[0].text, "آبخوان دار");
  assert.deepEqual(diagnostics[0].replacements, ["آبخوان‌دار"]);
  assert.equal(diagnostics[0].severity, "suggestion");
  assert.equal(diagnostics[0].autoFix, null);
});

test("does not report the exact preferred form", () => {
  const index = createPreferredWordIndex({ words: ["آبخوان‌دار"] });
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان‌دار", index), []);
});

test("user overrides take precedence over the seed form", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان‌دار"],
    overrides: { "آبخوان‌دار": "آبخوان دار" }
  });
  const diagnostics = findPreferredWordDiagnostics("آبخوان‌دار", index);
  assert.equal(diagnostics.length, 1);
  assert.deepEqual(diagnostics[0].replacements, ["آبخوان دار"]);
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان دار", index), []);
});

test("disabled seed entries are excluded even when an override exists", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان‌دار"],
    overrides: { "آبخوان‌دار": "آبخوان دار" },
    disabled: ["آبخوان‌دار"]
  });
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان‌دار", index), []);
});

test("conflicting normalized entries are treated as ambiguous", () => {
  const index = createPreferredWordIndex({ words: ["آبرو", "آب‌رو"] });
  assert.deepEqual(findPreferredWordDiagnostics("آب‌رو", index), []);
  assert.deepEqual(findPreferredWordDiagnostics("آبرو", index), []);
});

test("does not match preferred forms inside larger words or across punctuation", () => {
  const index = createPreferredWordIndex({ words: ["آبخوان‌دار"] });
  assert.deepEqual(findPreferredWordDiagnostics("پیشآبخوان دار", index), []);
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان، دار", index), []);
});

test("matches the longest available multiword form and preserves UTF-16 offsets", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان", "آبخوان‌دار"]
  });
  const input = "🙂 آبخوان دار";
  const diagnostics = findPreferredWordDiagnostics(input, index);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].start, 3);
  assert.equal(diagnostics[0].text, "آبخوان دار");
  assert.deepEqual(diagnostics[0].replacements, ["آبخوان‌دار"]);
});

test("custom preferred forms work without a matching seed entry", () => {
  const index = createPreferredWordIndex({
    words: [],
    customEntries: [{ form: "نام‌ویژه", type: "preferred" }]
  });
  const diagnostics = findPreferredWordDiagnostics("نام ویژه", index);
  assert.equal(diagnostics.length, 1);
  assert.deepEqual(diagnostics[0].replacements, ["نام‌ویژه"]);
});

test("custom accepted forms suppress seed suggestions for their normalized key", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان‌دار"],
    customEntries: [{ form: "آبخوان دار", type: "accepted" }]
  });
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان‌دار", index), []);
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان دار", index), []);
});

test("custom preferred forms override seed preferences and disabled seed entries", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان‌دار"],
    overrides: { "آبخوان‌دار": "آبخوان‌دارِ پیش‌فرض" },
    disabled: ["آبخوان‌دار"],
    customEntries: [{ form: "آبخوان دار", type: "preferred" }]
  });
  const diagnostics = findPreferredWordDiagnostics("آبخوان‌دار", index);
  assert.equal(diagnostics.length, 1);
  assert.deepEqual(diagnostics[0].replacements, ["آبخوان دار"]);
});

test("conflicting custom preferred forms remain unresolved", () => {
  const index = createPreferredWordIndex({
    words: ["آبخوان‌دار"],
    customEntries: [
      { form: "آبخوان دار", type: "preferred" },
      { form: "آبخواندار", type: "preferred" }
    ]
  });
  assert.deepEqual(findPreferredWordDiagnostics("آبخوان‌دار", index), []);
});

test("accepted custom entries take precedence over custom preferred entries", () => {
  const index = createPreferredWordIndex({
    words: [],
    customEntries: [
      { form: "نام‌ویژه", type: "preferred" },
      { form: "نام ویژه", type: "accepted" }
    ]
  });
  assert.deepEqual(findPreferredWordDiagnostics("نام‌ویژه", index), []);
});

test("rejects malformed custom preferred entries", () => {
  assert.throws(() => createPreferredWordIndex({
    words: [],
    customEntries: [{ form: "نام", type: "unknown" }]
  }), TypeError);
});

test("the integrated rule is review-only and controlled by the existing preference", () => {
  const input = "آبخوان دار";
  const index = createBundledPreferredWordIndex({
    words: ["آبخوان‌دار"]
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ preferredWordsEnabled: false }),
    context: { preferredWordIndex: index }
  });
  assert.equal(disabled.diagnostics.some((item) => item.ruleId === "fa.lexicon.preferred-words"), false);

  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ preferredWordsEnabled: true }),
    context: { preferredWordIndex: index }
  });
  const diagnostic = enabled.diagnostics.find((item) => item.ruleId === "fa.lexicon.preferred-words");
  assert.ok(diagnostic);
  assert.equal(diagnostic.severity, "suggestion");
  assert.equal(diagnostic.autoFix, null);
  assert.equal(enabled.fixes.length, 0);

  const typing = analyzeExperimentalText(input, {
    mode: "typing",
    settings: mapLegacyRuleSettings({ preferredWordsEnabled: true }),
    context: { preferredWordIndex: index }
  });
  assert.equal(typing.diagnostics.some((item) => item.ruleId === "fa.lexicon.preferred-words"), false);
});
