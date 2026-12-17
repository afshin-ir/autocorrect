"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const optionsSource = readFileSync(join(root, "options.js"), "utf8");
const optionsHtml = readFileSync(join(root, "options.html"), "utf8");
const optionsCss = readFileSync(join(root, "options.css"), "utf8");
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

test("culture dictionary search is always visible and uses concise wording", () => {
  assert.match(optionsHtml, /id="preferred-words" type="checkbox"/);
  assert.match(optionsHtml, /id="culture-search"/);
  assert.match(optionsHtml, /جست‌وجو در واژه‌های فرهنگ املایی خط فارسی/);
  assert.match(optionsHtml, /اگر مایل نیستید واژه‌ای براساس واژه‌هایی که در این فرهنگ هستند، اصلاح بشود، کافی است آن واژه را <strong class="culture-disable-word">خاموش<\/strong> کنید/);
  assert.match(optionsCss, /\.culture-content \{ padding: 0 16px 16px; \}/);
  assert.match(optionsCss, /#preferred-words-status \{ padding-inline: 16px; \}/);
  assert.match(optionsCss, /\.culture-disable-word \{ color: #b54c4c; font-weight: 700; \}/);
  assert.doesNotMatch(optionsHtml, /به‌طور پیش‌فرض خاموش است/);
  assert.doesNotMatch(optionsHtml, /تغییرها فقط در همین دستگاه ذخیره می‌شوند/);
  assert.doesNotMatch(optionsHtml, /برای دیدن مدخل‌ها/);
  assert.doesNotMatch(optionsHtml, /id="culture-toggle"/);
  assert.doesNotMatch(optionsHtml, /مدخل/);
  assert.match(optionsSource, /loadCultureWords/);
  assert.match(optionsSource, /renderCultureManager/);
  assert.match(optionsSource, /preferredWordsEnabled: false/);
  assert.doesNotMatch(optionsSource, /culturePanelExpanded|cultureToggle|مدخل/);
  assert.equal(data.words.length, 30867);
});

test("culture dictionary suggestions are never automatic fixes", () => {
  const { cultureSpellingsRule } = require("../core/rules/culture-spellings.js");
  assert.equal(cultureSpellingsRule.autoFixPolicy, "never");
  assert.equal(cultureSpellingsRule.defaultEnabled, false);
  assert.deepEqual(cultureSpellingsRule.modes, ["review"]);
});
