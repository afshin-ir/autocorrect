"use strict";

const preferredData = require("../preferred-words.json");

function normalizePreferredKey(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFC")
    .replace(/[\u064b-\u0652]/gu, "")
    .replace(/[\s\u200c]+/gu, "");
}

function createPreferredWordIndex(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("preferred-word options must be an object");
  }
  const words = options.words === undefined ? preferredData.words : options.words;
  const overrides = options.overrides ?? {};
  const disabled = options.disabled ?? [];
  const customEntries = options.customEntries ?? [];

  if (!Array.isArray(words) || words.some((word) => typeof word !== "string" || !word.trim())) {
    throw new TypeError("preferred words must be an array of non-empty strings");
  }
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("preferred-word overrides must be an object");
  }
  if (!Array.isArray(disabled) || disabled.some((word) => typeof word !== "string")) {
    throw new TypeError("disabled preferred words must be an array of strings");
  }
  if (!Array.isArray(customEntries) || customEntries.some((entry) =>
    !entry || typeof entry !== "object" || Array.isArray(entry) ||
    typeof entry.form !== "string" || !entry.form.trim() ||
    entry.form.trim().length > 128 || /[\u0000-\u001f\u007f]/u.test(entry.form) ||
    !["preferred", "accepted"].includes(entry.type)
  )) {
    throw new TypeError("custom preferred-word entries must contain a form and a supported type");
  }

  const disabledSet = new Set(disabled);
  const targetsByKey = new Map();

  for (const word of words) {
    if (disabledSet.has(word)) continue;
    const key = normalizePreferredKey(word);
    if (!key) continue;
    const override = overrides[word];
    const replacement = typeof override === "string" && override.trim()
      ? override.normalize("NFC")
      : word.normalize("NFC");
    const targets = targetsByKey.get(key) ?? new Set();
    targets.add(replacement);
    targetsByKey.set(key, targets);
  }

  const customTargetsByKey = new Map();
  const acceptedKeys = new Set();
  for (const entry of customEntries) {
    const form = entry.form.normalize("NFC").trim();
    const key = normalizePreferredKey(form);
    if (!key) continue;
    if (entry.type === "accepted") {
      acceptedKeys.add(key);
      continue;
    }
    const targets = customTargetsByKey.get(key) ?? new Set();
    targets.add(form);
    customTargetsByKey.set(key, targets);
  }

  for (const [key, targets] of customTargetsByKey) {
    if (targets.size === 1) targetsByKey.set(key, new Set(targets));
    else targetsByKey.delete(key);
  }
  for (const key of acceptedKeys) targetsByKey.delete(key);

  const entries = new Map();
  let maxKeyLength = 0;
  for (const [key, targets] of targetsByKey) {
    if (targets.size !== 1) continue;
    const replacement = [...targets][0];
    entries.set(key, replacement);
    maxKeyLength = Math.max(maxKeyLength, key.length);
  }

  return Object.freeze({ entries, maxKeyLength });
}

function findPreferredWordDiagnostics(inputText, index) {
  if (typeof inputText !== "string") throw new TypeError("inputText must be a string");
  if (!index || !(index.entries instanceof Map) || !Number.isInteger(index.maxKeyLength)) {
    throw new TypeError("preferred-word index is invalid");
  }
  if (!index.entries.size) return [];

  const tokens = [...inputText.matchAll(/[\p{L}\p{M}\p{N}_]+/gu)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length
  }));
  const diagnostics = [];
  let consumedUntil = -1;

  for (let startIndex = 0; startIndex < tokens.length; startIndex += 1) {
    const first = tokens[startIndex];
    if (first.start < consumedUntil) continue;

    let best = null;
    for (let endIndex = startIndex; endIndex < tokens.length; endIndex += 1) {
      const current = tokens[endIndex];
      if (endIndex > startIndex) {
        const separator = inputText.slice(tokens[endIndex - 1].end, current.start);
        if (!/^[\s\u200c]+$/u.test(separator)) break;
      }

      const raw = inputText.slice(first.start, current.end);
      const key = normalizePreferredKey(raw);
      if (!key || key.length > index.maxKeyLength) break;
      const replacement = index.entries.get(key);
      if (replacement && raw !== replacement) {
        best = { start: first.start, end: current.end, text: raw, replacement };
      }
    }

    if (!best) continue;
    diagnostics.push({
      start: best.start,
      end: best.end,
      text: best.text,
      severity: "suggestion",
      message: "صورت دیگری در فرهنگ املایی به‌عنوان صورت مرجّح ثبت شده است؛ انتخاب آن اختیاری است.",
      replacements: [best.replacement],
      autoFix: null,
      source: { title: "فرهنگ املایی خط فارسی" }
    });
    consumedUntil = best.end;
  }

  return diagnostics;
}

module.exports = {
  normalizePreferredKey,
  createPreferredWordIndex,
  findPreferredWordDiagnostics
};
