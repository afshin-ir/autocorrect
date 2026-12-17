"use strict";

const SEVERITIES = new Set(["error", "warning", "suggestion"]);
const FIX_POLICIES = new Set(["never", "safe-only", "explicit-only"]);

function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

function validateDiagnostic(diagnostic, inputText) {
  assert(typeof inputText === "string", "inputText must be a string");
  assert(isPlainObject(diagnostic), "diagnostic must be a plain object");
  assert(typeof diagnostic.ruleId === "string" && diagnostic.ruleId.trim(), "ruleId must be a non-empty string");
  assert(SEVERITIES.has(diagnostic.severity), "severity must be error, warning or suggestion");
  assert(typeof diagnostic.message === "string" && diagnostic.message.trim(), "message must be a non-empty string");
  assert(Array.isArray(diagnostic.replacements), "replacements must be an array");
  assert(diagnostic.replacements.every((value) => typeof value === "string"), "replacements must contain only strings");

  const hasNoRange = diagnostic.start === null && diagnostic.end === null;
  if (!hasNoRange) {
    assert(Number.isInteger(diagnostic.start) && Number.isInteger(diagnostic.end), "start and end must be integer UTF-16 offsets or both null");
    assert(diagnostic.start >= 0 && diagnostic.end >= diagnostic.start, "diagnostic range is invalid");
    assert(diagnostic.end <= inputText.length, "diagnostic range exceeds inputText");
    assert(typeof diagnostic.text === "string", "ranged diagnostic text must be a string");
    assert(inputText.slice(diagnostic.start, diagnostic.end) === diagnostic.text, "diagnostic text does not match its input range");
  } else {
    assert(diagnostic.text === null || diagnostic.text === "", "range-free diagnostic text must be null or empty");
  }

  assert(diagnostic.source === null || diagnostic.source === undefined || isPlainObject(diagnostic.source), "source must be a plain object or null");
  assert(diagnostic.autoFix === null || diagnostic.autoFix === undefined || isPlainObject(diagnostic.autoFix), "autoFix must be a plain object or null");
  if (diagnostic.autoFix) {
    assert(typeof diagnostic.autoFix.replacement === "string", "autoFix.replacement must be a string");
    assert(FIX_POLICIES.has(diagnostic.autoFix.policy), "autoFix.policy is invalid");
    assert(!hasNoRange, "range-free diagnostics cannot offer an automatic fix");
  }
  assert(diagnostic.groupId === null || diagnostic.groupId === undefined || typeof diagnostic.groupId === "string", "groupId must be a string or null");

  return {
    ruleId: diagnostic.ruleId,
    start: hasNoRange ? null : diagnostic.start,
    end: hasNoRange ? null : diagnostic.end,
    text: hasNoRange ? null : diagnostic.text,
    severity: diagnostic.severity,
    message: diagnostic.message,
    replacements: [...diagnostic.replacements],
    source: diagnostic.source ? { ...diagnostic.source } : null,
    autoFix: diagnostic.autoFix ? { ...diagnostic.autoFix } : null,
    groupId: diagnostic.groupId ?? null
  };
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!isPlainObject(value)) return value;
  return Object.keys(value).sort().reduce((result, key) => {
    result[key] = stableValue(value[key]);
    return result;
  }, {});
}

function diagnosticKey(diagnostic) {
  return JSON.stringify(stableValue(diagnostic));
}

function compareStrings(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareDiagnostics(left, right) {
  if (left.start === null && right.start !== null) return 1;
  if (left.start !== null && right.start === null) return -1;
  if (left.start !== right.start) return (left.start ?? 0) - (right.start ?? 0);
  if (left.end !== right.end) return (left.end ?? 0) - (right.end ?? 0);
  return compareStrings(left.ruleId, right.ruleId);
}

function normalizeDiagnostics(diagnostics, inputText) {
  assert(Array.isArray(diagnostics), "diagnostics must be an array");
  const unique = new Map();
  for (const raw of diagnostics) {
    const diagnostic = validateDiagnostic(raw, inputText);
    unique.set(diagnosticKey(diagnostic), diagnostic);
  }
  return [...unique.values()].sort(compareDiagnostics);
}

function rangesOverlap(left, right) {
  const leftEmpty = left.start === left.end;
  const rightEmpty = right.start === right.end;

  if (leftEmpty && rightEmpty) return left.start === right.start;
  if (leftEmpty) return left.start >= right.start && left.start < right.end;
  if (rightEmpty) return right.start >= left.start && right.start < left.end;
  return Math.max(left.start, right.start) < Math.min(left.end, right.end);
}

function candidateKey(candidate) {
  return JSON.stringify([
    candidate.start,
    candidate.end,
    candidate.text,
    candidate.replacement
  ]);
}

function compareCandidates(left, right) {
  return left.start - right.start ||
    left.end - right.end ||
    compareStrings(left.replacement, right.replacement) ||
    compareStrings(left.ruleIds[0], right.ruleIds[0]);
}

function resolveFixes(diagnostics, options = {}) {
  assert(Array.isArray(diagnostics), "diagnostics must be an array");
  const explicitRuleIds = new Set(options.explicitRuleIds || []);
  const candidatesByKey = new Map();

  for (const diagnostic of diagnostics) {
    if (diagnostic.start === null || !diagnostic.autoFix) continue;
    const { replacement, policy } = diagnostic.autoFix;
    const allowed = policy === "safe-only" ||
      (policy === "explicit-only" && explicitRuleIds.has(diagnostic.ruleId));
    if (!allowed || policy === "never") continue;

    const candidate = {
      start: diagnostic.start,
      end: diagnostic.end,
      text: diagnostic.text,
      replacement,
      ruleIds: [diagnostic.ruleId]
    };
    const key = candidateKey(candidate);
    const existing = candidatesByKey.get(key);
    if (existing) {
      if (!existing.ruleIds.includes(diagnostic.ruleId)) existing.ruleIds.push(diagnostic.ruleId);
      existing.ruleIds.sort(compareStrings);
    } else {
      candidatesByKey.set(key, candidate);
    }
  }

  const candidates = [...candidatesByKey.values()].sort(compareCandidates);
  const visited = new Set();
  const fixes = [];
  const conflicts = [];

  for (let index = 0; index < candidates.length; index += 1) {
    if (visited.has(index)) continue;
    const component = [];
    const queue = [index];
    visited.add(index);

    while (queue.length) {
      const current = queue.shift();
      component.push(candidates[current]);
      for (let other = 0; other < candidates.length; other += 1) {
        if (visited.has(other)) continue;
        if (rangesOverlap(candidates[current], candidates[other])) {
          visited.add(other);
          queue.push(other);
        }
      }
    }

    component.sort(compareCandidates);
    if (component.length === 1) {
      fixes.push(component[0]);
    } else {
      conflicts.push({
        start: Math.min(...component.map((item) => item.start)),
        end: Math.max(...component.map((item) => item.end)),
        candidates: component
      });
    }
  }

  fixes.sort(compareCandidates);
  conflicts.sort((left, right) => left.start - right.start || left.end - right.end);
  return { fixes, conflicts };
}

function applyFixes(inputText, fixes) {
  assert(typeof inputText === "string", "inputText must be a string");
  assert(Array.isArray(fixes), "fixes must be an array");

  const ordered = [...fixes].sort(compareCandidates);
  for (let index = 0; index < ordered.length; index += 1) {
    const fix = ordered[index];
    assert(Number.isInteger(fix.start) && Number.isInteger(fix.end), "fix range must use integer UTF-16 offsets");
    assert(fix.start >= 0 && fix.end >= fix.start && fix.end <= inputText.length, "fix range is invalid");
    assert(typeof fix.text === "string" && inputText.slice(fix.start, fix.end) === fix.text, "fix text does not match its input range");
    assert(typeof fix.replacement === "string", "fix replacement must be a string");
    for (let previous = 0; previous < index; previous += 1) {
      assert(!rangesOverlap(ordered[previous], fix), "fixes contain overlapping ranges");
    }
  }

  let output = inputText;
  for (const fix of [...ordered].reverse()) {
    output = output.slice(0, fix.start) + fix.replacement + output.slice(fix.end);
  }
  return output;
}

const api = {
  validateDiagnostic,
  normalizeDiagnostics,
  resolveFixes,
  applyFixes
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
}
