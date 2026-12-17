"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const optionsSource = readFileSync(join(root, "options.js"), "utf8");
const optionsHtml = readFileSync(join(root, "options.html"), "utf8");
const reviewController = readFileSync(join(root, "review-controller.js"), "utf8");
const engine = readFileSync(join(root, "core", "experimental-engine.js"), "utf8");
const data = JSON.parse(readFileSync(join(root, "data", "culture-spellings.json"), "utf8"));

test("culture dictionary settings and personal overrides are retained", () => {
  for (const key of [
    "preferredWordsEnabled",
    "preferredWordOverrides",
    "preferredWordDisabled",
    "preferredWordCustomEntries"
  ]) {
    assert.ok(optionsSource.includes(key), `settings and backup compatibility should retain ${key}`);
  }
  assert.match(reviewController, /cultureSpellings:\s*\{/);
  assert.match(reviewController, /storage\.preferredWordOverrides/);
  assert.match(reviewController, /storage\.preferredWordDisabled/);
  assert.match(engine, /cultureSpellingsRule/);
});

test("culture dictionary control is optional and its manager is available", () => {
  assert.match(optionsHtml, /id="preferred-words" type="checkbox"/);
  assert.match(optionsHtml, /به‌طور پیش‌فرض خاموش است/);
  assert.match(optionsHtml, /id="culture-toggle"/);
  assert.match(optionsHtml, /id="culture-search"/);
  assert.match(optionsSource, /loadCultureWords/);
  assert.match(optionsSource, /renderCultureManager/);
  assert.match(optionsSource, /preferredWordsEnabled: false/);
  assert.equal(data.words.length, 30867);
});

test("culture dictionary suggestions are never automatic fixes", () => {
  const { cultureSpellingsRule } = require("../core/rules/culture-spellings.js");
  assert.equal(cultureSpellingsRule.autoFixPolicy, "never");
  assert.equal(cultureSpellingsRule.defaultEnabled, false);
  assert.deepEqual(cultureSpellingsRule.modes, ["review"]);
});
