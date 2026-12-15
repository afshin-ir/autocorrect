const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { pluralHaRule } = require("../core/rules/plural-ha.js");

function run(text, mode = "review", enabled = true) {
  const registry = createRuleRegistry([pluralHaRule]);
  return analyzeText(text, {
    registry,
    mode,
    settings: { "fa.halfspace.plural-ha": enabled }
  });
}

function legacyHaAtEnd(text) {
  const suffix = "(هایشان|هایمان|هایتان|هایش|هایم|هایت|های|ها)";
  const boundary = "(^|[^\\p{L}\\p{M}\\p{N}_])";
  const canonical = new RegExp(boundary + "[\\p{L}\\p{M}\\u200c]+\\u200c" + suffix + "$", "u");
  if (canonical.test(text)) return null;

  const spaced = new RegExp(boundary + "([\\p{L}\\p{M}\\u200c]+) +(" + suffix + ")$", "u").exec(text);
  if (spaced) {
    const stem = spaced[2].replace(/\u200c+$/u, "");
    const wholeWord = stem + spaced[3];
    if (["تنها", "رها", "بها", "آها", "مها"].some((item) => wholeWord.startsWith(item))) return null;
    return {
      start: spaced.index + spaced[1].length,
      end: text.length,
      text: text.slice(spaced.index + spaced[1].length),
      replacement: stem + "\u200c" + spaced[3]
    };
  }

  const attached = new RegExp(boundary + "([\\p{L}\\p{M}\\u200c]+?)(" + suffix + ")$", "u").exec(text);
  if (attached) {
    const stem = attached[2].replace(/\u200c+$/u, "");
    const wholeWord = stem + attached[3];
    if (["تنها", "رها", "بها", "آها", "مها"].some((item) => wholeWord.startsWith(item))) return null;
    const start = attached.index + attached[1].length;
    const original = text.slice(start);
    const replacement = stem + "\u200c" + attached[3];
    if (original !== replacement) {
      return { start, end: text.length, text: original, replacement };
    }
  }
  return null;
}

function legacyScan(text) {
  const results = [];
  for (let end = 1; end <= text.length; end += 1) {
    const next = text.slice(end, end + 1);
    if (next && /[\p{L}\p{M}\p{N}_]/u.test(next)) continue;
    const result = legacyHaAtEnd(text.slice(0, end));
    if (result) results.push(result);
  }
  return results;
}

test("corrects spaced plural ها and its attached pronoun forms", () => {
  const input = "کتاب ها و کتاب هایمان";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["کتاب ها", "کتاب هایمان"]);
  assert.equal(applyFixes(input, result.fixes), "کتاب‌ها و کتاب‌هایمان");
});

test("corrects attached plural ها forms", () => {
  const input = "کتابها، کتابهایمان و کتابهایشان";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["کتابها", "کتابهایمان", "کتابهایشان"]);
  assert.equal(applyFixes(input, result.fixes), "کتاب‌ها، کتاب‌هایمان و کتاب‌هایشان");
});

test("does not report already half-spaced forms", () => {
  const result = run("کتاب‌ها و کتاب‌هایمان");
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves the current exception list", () => {
  for (const input of ["تنها", "تنها ها", "رها", "بها", "آها", "مها"]) {
    assert.equal(run(input).diagnostics.length, 0, input);
  }
});

test("handles ZWNJ before a separately typed plural suffix", () => {
  const result = run("کتاب‌ ها");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.fixes[0].replacement, "کتاب‌ها");
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(کتاب ها)، دفترها؛ و نامه هایشان!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "(کتاب‌ها)، دفتر‌ها؛ و نامه‌هایشان!");
});

test("does not match inside a larger word or across non-ASCII whitespace", () => {
  for (const input of ["کلم‌کتابها", "کتاب\u00a0ها", "کتاب\nها", "کتاب_ها"]) {
    assert.equal(run(input).diagnostics.length, 0, input);
  }
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 کتاب ها";
  const result = run(input);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(input.slice(result.diagnostics[0].start, result.diagnostics[0].end), "کتاب ها");
});

test("supports both typing and review modes without mutating input", () => {
  const input = "کتاب ها";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "کتاب ها");
});

test("honors the registry setting when disabled", () => {
  assert.equal(run("کتاب ها", "review", false).diagnostics.length, 0);
});

test("matches the existing typing detector across a representative corpus", () => {
  const corpus = [
    "کتاب ها",
    "کتابها",
    "کتاب هایمان",
    "کتابهایمان",
    "کتاب‌هایشان",
    "تنها",
    "تنها ها",
    "رها",
    "بها",
    "آها",
    "مها",
    "خانهها",
    "درها و دیوارها",
    "کتابخانه ها",
    "کوهها",
    "کتاب‌ ها",
    "کتاب ها و دفترها",
    "😀 کتاب ها",
    "کتاب\u00a0ها",
    "کتاب\nها",
    "کتاب_ها"
  ];

  for (const input of corpus) {
    const expected = legacyScan(input).map(({ start, end, text, replacement }) => ({
      start, end, text, replacement
    }));
    const actual = run(input).diagnostics.map((item) => ({
      start: item.start,
      end: item.end,
      text: item.text,
      replacement: item.replacements[0]
    }));
    assert.deepEqual(actual, expected, input);
  }
});
