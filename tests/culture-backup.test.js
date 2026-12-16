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

test("legacy culture settings are preserved only for backup compatibility", () => {
  for (const key of [
    "preferredWordsEnabled",
    "preferredWordOverrides",
    "preferredWordDisabled",
    "preferredWordCustomEntries"
  ]) {
    assert.ok(optionsSource.includes(key), `backup compatibility should retain ${key}`);
  }
  assert.doesNotMatch(reviewController, /preferredWordIndex|preferredWordOverrides|preferredWordDisabled|preferredWordCustomEntries/);
  assert.doesNotMatch(engine, /preferredWordsRule|preferred-words/);
});

test("culture dictionary manager and active controls are retired", () => {
  assert.doesNotMatch(optionsHtml, /culture-manager|preferred-words|culture-search/);
  assert.doesNotMatch(optionsSource, /normalizeCustomCultureEntries|renderCultureManager|loadCultureWords/);
  assert.doesNotMatch(reviewController, /preferredWordIndex/);
});
