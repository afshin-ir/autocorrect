const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { hamLexicon } = require("../core/data/prefix-ham-lexicon.js");
const { prefixHamRule } = require("../core/rules/prefix-ham.js");

function run(text, mode = "review", enabled = true, lexicon = hamLexicon) {
  const registry = createRuleRegistry([prefixHamRule]);
  return analyzeText(text, {
    registry,
    mode,
    context: lexicon ? { lexicon } : {},
    settings: { [prefixHamRule.id]: enabled }
  });
}

test("corrects spaced forms of documented هم compounds", () => {
  const input = "هم اتاق، هم بازی، هم پایه، هم قدم، هم گروه، هم نسل، هم نگاشت، هم مخرج و هم وطن";
  const result = run(input);
  assert.equal(result.diagnostics.length, 9);
  assert.equal(
    applyFixes(input, result.fixes),
    "هم‌اتاق، هم‌بازی، هم‌پایه، هم‌قدم، هم‌گروه، هم‌نسل، هم‌نگاشت، هم‌مخرج و هم‌وطن"
  );
});

test("corrects attached forms of documented هم compounds", () => {
  const input = "هماتاق، همبازی، همپایه، همقدم، همگروه، هم‌نسل، هم‌نگاشت، هم‌مخرج و هموطن";
  const result = run(input);
  assert.equal(result.diagnostics.length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "هم‌اتاق، هم‌بازی، هم‌پایه، هم‌قدم، هم‌گروه، هم‌نسل، هم‌نگاشت، هم‌مخرج و هم‌وطن"
  );
});

test("removes half-spaces from lexicalized هم exceptions", () => {
  const input = "هم‌اره، هم‌ان، هم‌اورد، هم‌آهنگ، هم‌ایش، هم‌باز، هم‌تا، هم‌چنان، هم‌چنین، هم‌چو، هم‌چون، هم‌دل، هم‌دم، هم‌دیگر، هم‌راه، هم‌زن، هم‌سان، هم‌سایه، هم‌سر، هم‌شهری، هم‌شیره، هم‌کار، هم‌کرد، هم‌کف، هم‌گن، هم‌گون، هم‌و، هم‌وار، هم‌واره، هم‌وند، هم‌یدون و هم‌ین";
  const result = run(input);
  assert.equal(result.diagnostics.length, 32);
  assert.equal(
    applyFixes(input, result.fixes),
    "هماره، همان، هماورد، هماهنگ، همایش، همباز، همتا، همچنان، همچنین، همچو، همچون، همدل، همدم، همدیگر، همراه، همزن، همسان، همسایه، همسر، همشهری، همشیره، همکار، همکرد، همکف، همگن، همگون، همو، هموار، همواره، هموند، همیدون و همین"
  );
});

test("keeps lexicalized exceptions attached and known compounds half-spaced", () => {
  const input = "هماره، همان، هماورد، هماهنگ، همایش، همباز، همتا، همچنان، همچنین، همچو، همچون، همدل، همدم، همدیگر، همراه، همزن، همسان، همسایه، همسر، همشهری، همشیره، همکار، همکرد، همکف، همگن، همگون، همو، هموار، همواره، هموند، همیدون، همین، هم‌اتاق و هم‌وطن";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not guess at unknown or syntactically ambiguous هم phrases", () => {
  const input = "هم راه و هم کتاب";
  assert.equal(run(input).diagnostics.length, 0);
});

test("preserves هم as an independent emphatic particle", () => {
  const input = "هم می‌دانم، هم نیست اندردوزخ جایگاه کافران را";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not guess when no lexicon is supplied", () => {
  assert.equal(run("هم اتاق و هم راه", "review", true, null).diagnostics.length, 0);
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(هم اتاق)، اما هم‌راه و هماتاق!";
  assert.equal(
    applyFixes(input, run(input).fixes),
    "(هم‌اتاق)، اما همراه و هم‌اتاق!"
  );
});

test("uses UTF-16 offsets after supplementary characters", () => {
  const input = "😀 هم اتاق و هم‌راه";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes without mutating input", () => {
  const input = "هم اتاق";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "هم اتاق");
});

test("honors registry settings when disabled", () => {
  assert.equal(run("هم اتاق و هم‌راه", "review", false).diagnostics.length, 0);
});

test("keeps the rule limited to explicit compound and exception lexicon entries", () => {
  assert.equal(hamLexicon.hasFeature("اتاق", "hamPrefixRequired", true), true);
  assert.equal(hamLexicon.hasFeature("همراه", "hamLexicalized", true), true);
  assert.equal(hamLexicon.hasFeature("کتاب", "hamPrefixRequired", true), false);
});
