const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { verbalSuffixRule } = require("../core/rules/verbal-suffix.js");

function run(inputText, mode = "review", enabled = true) {
  return analyzeText(inputText, {
    registry: createRuleRegistry([verbalSuffixRule]),
    mode,
    settings: { [verbalSuffixRule.id]: enabled }
  });
}

test("corrects spaced present-tense suffixes after final heh", () => {
  const input = "خسته ام، خسته ای؟ خسته ایم؛ خسته اید و خسته اند.";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), [
    "خسته ام", "خسته ای", "خسته ایم", "خسته اید", "خسته اند"
  ].filter((value) => !value.endsWith("خسته ای")));
  assert.equal(
    applyFixes(input, result.fixes),
    "خسته‌ام، خسته ای؟ خسته‌ایم؛ خسته‌اید و خسته‌اند."
  );
});

test("supports both فعل بودن and participle examples from the official table", () => {
  const input = "خسته است؛ خسته‌ام؛ رفته ایم؛ خانه اند.";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "خسته است؛ خسته‌ام؛ رفته‌ایم؛ خانه‌اند."
  );
  assert.equal(result.diagnostics.length, 2);
});

test("finds multiple matches and preserves punctuation and surrounding text", () => {
  const input = "(خسته ام)، سپس رفته اند! و خانه ایم؟";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "(خسته‌ام)، سپس رفته‌اند! و خانه‌ایم؟"
  );
  assert.equal(result.diagnostics.length, 3);
});

test("does not alter already half-spaced forms or the ambiguous suffix ای", () => {
  const input = "خسته‌ام، رفته‌ایم، خانه ای و خسته ای.";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not match words that do not end in heh or unrelated suffixes", () => {
  const input = "کتاب ام، خسته این، خانه ایی، خسته بودند.";
  assert.equal(run(input).diagnostics.length, 0);
});

test("uses exact UTF-16 ranges after supplementary characters", () => {
  const input = "😀 خسته ام؛ رفته اند";
  const result = run(input);
  assert.equal(result.diagnostics.length, 2);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes without mutating input", () => {
  const input = "خسته ام";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "خسته ام");
});

test("honors the registry setting when disabled", () => {
  assert.equal(run("خسته ام", "review", false).diagnostics.length, 0);
});

test("uses the current Academy orthography as its source", () => {
  const item = run("خسته ام").diagnostics[0];
  assert.equal(item.source.title, "دستور خط فارسی (ویرایش جدید)");
  assert.match(item.source.locator, /ص ۴۲/u);
  assert.equal(item.autoFix.policy, "safe-only");
});
