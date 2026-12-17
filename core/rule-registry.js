"use strict";

const VALID_SEVERITIES = new Set(["error", "warning", "suggestion"]);
const VALID_FIX_POLICIES = new Set(["never", "safe-only", "explicit-only"]);
const VALID_MODES = new Set(["typing", "review"]);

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

function validateRule(rule) {
  if (!isPlainObject(rule)) throw new TypeError("rule must be a plain object");
  if (typeof rule.id !== "string" || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/i.test(rule.id)) {
    throw new TypeError("rule.id must be a stable non-empty identifier");
  }
  if (typeof rule.category !== "string" || !rule.category.trim()) {
    throw new TypeError("rule.category must be a non-empty string");
  }
  if (typeof rule.defaultEnabled !== "boolean") {
    throw new TypeError("rule.defaultEnabled must be a boolean");
  }
  if (!VALID_SEVERITIES.has(rule.defaultSeverity)) {
    throw new TypeError("rule.defaultSeverity is invalid");
  }
  if (rule.source !== null && !isPlainObject(rule.source)) {
    throw new TypeError("rule.source must be a plain object or null");
  }
  if (typeof rule.analyze !== "function") {
    throw new TypeError("rule.analyze must be a function");
  }
  if (!VALID_FIX_POLICIES.has(rule.autoFixPolicy)) {
    throw new TypeError("rule.autoFixPolicy is invalid");
  }

  const modes = rule.modes === undefined ? ["typing", "review"] : rule.modes;
  if (!Array.isArray(modes) || modes.length === 0 ||
      modes.some((mode) => !VALID_MODES.has(mode)) ||
      new Set(modes).size !== modes.length) {
    throw new TypeError("rule.modes must contain unique supported modes");
  }

  return Object.freeze({
    id: rule.id,
    category: rule.category,
    defaultEnabled: rule.defaultEnabled,
    defaultSeverity: rule.defaultSeverity,
    source: rule.source === null ? null : cloneAndFreeze(rule.source),
    analyze: rule.analyze,
    autoFixPolicy: rule.autoFixPolicy,
    modes: Object.freeze([...modes].sort())
  });
}

function createRuleRegistry(initialRules = []) {
  if (!Array.isArray(initialRules)) throw new TypeError("initialRules must be an array");
  const rules = new Map();

  function register(rule) {
    const normalized = validateRule(rule);
    if (rules.has(normalized.id)) {
      throw new TypeError("duplicate rule id: " + normalized.id);
    }
    rules.set(normalized.id, normalized);
    return api;
  }

  function unregister(ruleId) {
    return rules.delete(ruleId);
  }

  function get(ruleId) {
    return rules.get(ruleId) || null;
  }

  function list() {
    return [...rules.values()].sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    );
  }

  function select({ mode = "review", settings = {} } = {}) {
    if (!VALID_MODES.has(mode)) throw new TypeError("mode must be typing or review");
    if (!isPlainObject(settings)) throw new TypeError("settings must be a plain object");

    return list().filter((rule) => {
      const enabled = Object.prototype.hasOwnProperty.call(settings, rule.id)
        ? settings[rule.id]
        : rule.defaultEnabled;
      if (typeof enabled !== "boolean") {
        throw new TypeError("setting for " + rule.id + " must be a boolean");
      }
      return enabled && rule.modes.includes(mode);
    });
  }

  const api = Object.freeze({ register, unregister, get, list, select });
  for (const rule of initialRules) register(rule);
  return api;
}

module.exports = {
  createRuleRegistry,
  validateRule
};
