"use strict";

function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneAndFreeze(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(cloneAndFreeze));
  if (isPlainObject(value)) {
    const copy = {};
    for (const [key, item] of Object.entries(value)) copy[key] = cloneAndFreeze(item);
    return Object.freeze(copy);
  }
  return value;
}

function normalizeLookupForm(form) {
  if (typeof form !== "string" || !form.trim()) {
    throw new TypeError("lookup form must be a non-empty string");
  }
  return form.normalize("NFC");
}

function validateSource(source) {
  if (!isPlainObject(source)) throw new TypeError("each source must be a plain object");
  if (typeof source.id !== "string" || !source.id.trim()) {
    throw new TypeError("source.id must be a non-empty string");
  }
  if (typeof source.title !== "string" || !source.title.trim()) {
    throw new TypeError("source.title must be a non-empty string");
  }
  if (typeof source.license !== "string" || !source.license.trim()) {
    throw new TypeError("source.license must be explicit");
  }
  if (source.url !== null && source.url !== undefined &&
      (typeof source.url !== "string" || !/^https:\/\//u.test(source.url))) {
    throw new TypeError("source.url must be an HTTPS URL or null");
  }
  for (const field of ["version", "attribution"]) {
    if (source[field] !== null && source[field] !== undefined &&
        typeof source[field] !== "string") {
      throw new TypeError("source." + field + " must be a string or null");
    }
  }
  return Object.freeze({
    id: source.id,
    title: source.title,
    license: source.license,
    url: source.url ?? null,
    version: source.version ?? null,
    attribution: source.attribution ?? null
  });
}

function validateEntry(entry, sourceIds) {
  if (!isPlainObject(entry)) throw new TypeError("each lexicon entry must be a plain object");
  if (typeof entry.form !== "string" || !entry.form.trim()) {
    throw new TypeError("entry.form must be a non-empty string");
  }
  if (entry.lemma !== undefined &&
      (typeof entry.lemma !== "string" || !entry.lemma.trim())) {
    throw new TypeError("entry.lemma must be a non-empty string when provided");
  }
  if (typeof entry.sourceId !== "string" || !sourceIds.has(entry.sourceId)) {
    throw new TypeError("entry.sourceId must refer to a registered source");
  }
  if (entry.features !== undefined && !isPlainObject(entry.features)) {
    throw new TypeError("entry.features must be a plain object");
  }

  const features = entry.features ?? {};
  for (const [name, value] of Object.entries(features)) {
    if (!/^[a-z][a-zA-Z0-9]*$/u.test(name)) {
      throw new TypeError("feature names must be stable lower-camel identifiers");
    }
    const validScalar = value === null ||
      typeof value === "string" ||
      typeof value === "boolean" ||
      typeof value === "number";
    if (!validScalar || (typeof value === "number" && !Number.isFinite(value))) {
      throw new TypeError("feature values must be finite scalar strings, booleans, numbers or null");
    }
  }

  return Object.freeze({
    form: entry.form.normalize("NFC"),
    lemma: (entry.lemma ?? entry.form).normalize("NFC"),
    sourceId: entry.sourceId,
    features: cloneAndFreeze(features)
  });
}

function createLexicon({ sources = [], entries = [] } = {}) {
  if (!Array.isArray(sources)) throw new TypeError("sources must be an array");
  if (!Array.isArray(entries)) throw new TypeError("entries must be an array");

  const sourceMap = new Map();
  for (const source of sources) {
    const normalized = validateSource(source);
    if (sourceMap.has(normalized.id)) {
      throw new TypeError("duplicate source id: " + normalized.id);
    }
    sourceMap.set(normalized.id, normalized);
  }

  const sourceIds = new Set(sourceMap.keys());
  const byForm = new Map();
  const normalizedEntries = entries.map((entry) => validateEntry(entry, sourceIds));

  for (const entry of normalizedEntries) {
    const current = byForm.get(entry.form) ?? [];
    const duplicate = current.some((item) =>
      item.sourceId === entry.sourceId &&
      item.lemma === entry.lemma &&
      JSON.stringify(item.features) === JSON.stringify(entry.features)
    );
    if (!duplicate) {
      current.push(entry);
      current.sort((left, right) =>
        left.sourceId < right.sourceId ? -1 : left.sourceId > right.sourceId ? 1 : 0
      );
      byForm.set(entry.form, current);
    }
  }

  for (const [form, formEntries] of byForm) {
    byForm.set(form, Object.freeze(formEntries));
  }

  const allEntries = Object.freeze([...byForm.values()].flat().sort((left, right) =>
    left.form < right.form ? -1 :
      left.form > right.form ? 1 :
        left.sourceId < right.sourceId ? -1 :
          left.sourceId > right.sourceId ? 1 : 0
  ));

  return Object.freeze({
    has(form) {
      return byForm.has(normalizeLookupForm(form));
    },
    lookup(form) {
      return byForm.get(normalizeLookupForm(form)) ?? Object.freeze([]);
    },
    hasFeature(form, featureName, expectedValue = true) {
      if (typeof featureName !== "string" || !featureName.trim()) {
        throw new TypeError("featureName must be a non-empty string");
      }
      return (byForm.get(normalizeLookupForm(form)) ?? []).some((entry) =>
        Object.prototype.hasOwnProperty.call(entry.features, featureName) &&
        entry.features[featureName] === expectedValue
      );
    },
    list() {
      return allEntries;
    },
    sources() {
      return Object.freeze([...sourceMap.values()].sort((left, right) =>
        left.id < right.id ? -1 : left.id > right.id ? 1 : 0
      ));
    }
  });
}

module.exports = {
  createLexicon
};
