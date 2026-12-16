"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeCultureSpellings, buildCultureIndex, cultureSpellingsRule, BASE_WORDS } = require("../core/rules/culture-spellings.js");
const { analyzeExperimentalText } = require("../core/experimental-engine.js");
const { mapLegacyRuleSettings } = require("../core/settings-policy.js");

test("loads the restored culture spelling bank with its source attribution", () => {
  assert.equal(BASE_WORDS.length, 30867);
  assert.ok(BASE_WORDS.includes("آب‌صاف‌کُن"));
  assert.ok(BASE_WORDS.includes("باشکوه"));
  assert.equal(cultureSpellingsRule.source.title, "فرهنگ املایی خط فارسی");
  assert.equal(cultureSpellingsRule.source.authors, "علی‌اشرف صادقی و زهرا زندی‌مقدم");
  assert.equal(cultureSpellingsRule.source.publicationYear, "۱۳۹۲");
});

test("suggests the culture spelling for separated and half-spaced variants", () => {
  const input = "آب صاف کن، با شکوه";
  const reports = analyzeCultureSpellings(input);
  assert.deepEqual(reports.map((item) => item.replacements[0]), ["آب‌صاف‌کُن", "باشکوه"]);
  assert.deepEqual(reports.map((item) => input.slice(item.start, item.end)), ["آب صاف کن", "با شکوه"]);
  assert.ok(reports.every((item) => item.severity === "suggestion" && item.autoFix === null));
});

test("uses a user's preferred override and never automatically fixes it", () => {
  const input = "آب صاف کن";
  const context = { cultureSpellings: { overrides: { "آب‌صاف‌کُن": "آب‌صاف‌کن" }, disabled: [] } };
  const reports = analyzeCultureSpellings(input, context);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].replacements[0], "آب‌صاف‌کن");
  assert.equal(reports[0].autoFix, null);
  assert.equal(cultureSpellingsRule.autoFixPolicy, "never");
});

test("allows a user to disable an individual culture entry", () => {
  const input = "آب صاف کن";
  const context = { cultureSpellings: { overrides: {}, disabled: ["آب‌صاف‌کُن"] } };
  assert.equal(analyzeCultureSpellings(input, context).length, 0);
});

test("skips ambiguous normalized keys rather than choosing an arbitrary form", () => {
  const context = { cultureSpellings: { overrides: {}, disabled: [] } };
  const index = buildCultureIndex(context);
  assert.ok(index instanceof Map);
  // Both «آبرو» and «آب‌رو» share a normalized key, so the engine must not guess.
  assert.equal(index.has("آبرو"), false);
  assert.equal(analyzeCultureSpellings("آب رو", context).length, 0);
});

test("the culture spelling rule is disabled by default and review-only", () => {
  assert.equal(cultureSpellingsRule.defaultEnabled, false);
  assert.deepEqual(cultureSpellingsRule.modes, ["review"]);
});

test("the restored checkbox enables culture suggestions only when explicitly selected", () => {
  const input = "آب صاف کن";
  const defaultResult = analyzeExperimentalText(input, { mode: "review" });
  const enabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ preferredWordsEnabled: true }),
    context: { cultureSpellings: { overrides: {}, disabled: [] } }
  });
  const disabled = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({ preferredWordsEnabled: false }),
    context: { cultureSpellings: { overrides: {}, disabled: [] } }
  });
  assert.ok(defaultResult.diagnostics.every((item) => item.ruleId !== cultureSpellingsRule.id));
  assert.ok(enabled.diagnostics.some((item) => item.ruleId === cultureSpellingsRule.id));
  assert.ok(disabled.diagnostics.every((item) => item.ruleId !== cultureSpellingsRule.id));
  assert.ok(enabled.diagnostics.every((item) => item.autoFix === null));
});
