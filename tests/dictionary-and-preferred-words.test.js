"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const dictionary = JSON.parse(readFileSync(join(root, "dictionary.json"), "utf8"));

test("the independent typo bank remains available", () => {
  assert.ok(Array.isArray(dictionary.rules));
  assert.equal(dictionary.rules.length, 1060);
  assert.ok(dictionary.rules.every((item) =>
    item && typeof item.trigger === "string" && typeof item.replace === "string"
  ));
});

test("retired orthographic and second-edition word lists are not shipped", () => {
  assert.equal(existsSync(join(root, "preferred-words.json")), false);
  assert.equal(existsSync(join(root, "book-variants.json")), false);
  const background = readFileSync(join(root, "background.js"), "utf8");
  const options = readFileSync(join(root, "options.js"), "utf8");
  assert.doesNotMatch(background, /preferred-words\.json|book-variants\.json/);
  assert.doesNotMatch(options, /preferred-words\.json|book-variants\.json/);
});
