"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const optionsSource = readFileSync(join(root, "options.js"), "utf8");
const reviewControllerSource = readFileSync(join(root, "review-controller.js"), "utf8");

function sourceBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "missing source marker: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing end marker: " + endMarker);
  return source.slice(start, end);
}

function loadCustomEntryNormalizer() {
  const source = sourceBetween(
    optionsSource,
    "function normalizeCustomCultureEntries(value) {",
    "\nfunction rebuildCultureAmbiguity"
  );
  return new Function("normalizeCultureKey", source + "\nreturn normalizeCustomCultureEntries;")(
    (value) => value.normalize("NFC")
      .replace(/[\u064b-\u0652]/gu, "")
      .replace(/[\s\u200c]+/gu, "")
  );
}

test("custom culture entries are normalized and invalid entries are rejected without hiding conflicts", () => {
  const normalize = loadCustomEntryNormalizer();
  assert.deepEqual(normalize([
    { form: "نام‌ویژه", type: "preferred" },
    { form: "نام ویژه", type: "accepted" },
    { form: "نام نامعتبر", type: "unknown" },
    { form: "", type: "preferred" },
    null
  ]), [
    { form: "نام‌ویژه", type: "preferred" },
    { form: "نام ویژه", type: "accepted" }
  ]);
});

test("version-four backups include personal culture entries", () => {
  assert.match(optionsSource, /version:\s*4/u);
  assert.match(optionsSource, /preferredWordCustomEntries:\s*cultureCustomEntries/u);
  assert.match(optionsSource, /cultureCustomEntries = normalizeCustomCultureEntries\(data\.preferredWordCustomEntries\)/u);
  assert.ok(optionsSource.includes("cultureOverrides = {};"));
  assert.ok(optionsSource.includes("new Set(data.preferredWordDisabled.filter"));
  assert.ok(reviewControllerSource.includes('key === "preferredWordCustomEntries"'));
});
