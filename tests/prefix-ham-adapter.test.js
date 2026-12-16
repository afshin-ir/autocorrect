const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { hamLexicon } = require("../core/data/prefix-ham-lexicon.js");
const { prefixHamRules, prefixHamRule, ambiguousSpacedHamRule } = require("../core/rules/prefix-ham.js");

function run(text, mode = "review", enabled = true, lexicon = hamLexicon) {
  const registry = createRuleRegistry(prefixHamRules);
  return analyzeText(text, {
    registry,
    mode,
    context: lexicon ? { lexicon } : {},
    settings: Object.fromEntries(prefixHamRules.map((rule) => [rule.id, enabled]))
  });
}
function byRule(result, id) {
  return result.diagnostics.filter((item) => item.ruleId === id);
}

test("suggests spaced forms of documented هم compounds without auto-fixing", () => {
  const input = "هم اتاق، هم بازی، هم پایه، هم قدم، هم گروه، هم نسل، هم نگاشت، هم مخرج و هم وطن";
  const result = run(input);
  const suggestions = byRule(result, ambiguousSpacedHamRule.id);
  assert.equal(suggestions.length, 9);
  assert.equal(result.fixes.length, 0);
  assert.equal(
    suggestions.map((item) => item.replacements[0]).join("، "),
    "هم‌اتاق، هم‌بازی، هم‌پایه، هم‌قدم، هم‌گروه، هم‌نسل، هم‌نگاشت، هم‌مخرج، هم‌وطن"
  );
});

test("corrects attached forms of documented هم compounds", () => {
  const input = "هماتاق، همبازی، همپایه، همقدم، همگروه، هم‌نسل، هم‌نگاشت، هم‌مخرج و هموطن";
  const result = run(input);
  assert.equal(byRule(result, prefixHamRule.id).length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "هم‌اتاق، هم‌بازی، هم‌پایه، هم‌قدم، هم‌گروه، هم‌نسل، هم‌نگاشت، هم‌مخرج و هم‌وطن"
  );
});

test("removes half-spaces from lexicalized هم exceptions", () => {
  const input = "هم‌اره، هم‌ان، هم‌اورد، هم‌آهنگ، هم‌ایش، هم‌باز، هم‌تا، هم‌چنان، هم‌چنین، هم‌چو، هم‌چون، هم‌دل، هم‌دم، هم‌دیگر، هم‌راه، هم‌زن، هم‌سان، هم‌سایه، هم‌سر، هم‌شهری، هم‌شیره، هم‌کار، هم‌کرد، هم‌کف، هم‌گن، هم‌گون، هم‌و، هم‌وار، هم‌واره، هم‌وند، هم‌یدون و هم‌ین";
  const result = run(input);
  assert.equal(byRule(result, prefixHamRule.id).length, 32);
  assert.equal(
    applyFixes(input, result.fixes),
    "هماره، همان، هماورد، هماهنگ، همایش، همباز، همتا، همچنان، همچنین، همچو، همچون، همدل، همدم، همدیگر، همراه، همزن، همسان، همسایه، همسر، همشهری، همشیره، همکار، همکرد، همکف، همگن، همگون، همو، هموار، همواره، هموند، همیدون و همین"
  );
});

test("keeps lexicalized exceptions attached and known compounds half-spaced", () => {
  const input = "هماره، همان، هماورد، هماهنگ، همایش، همباز، همتا، همچنان، همچنین، همچو، همچون، همدل، همدم، همدیگر، همراه، همزن، همسان، همسایه، همسر، همشهری، همشیره، همکار، همکرد، همکف، همگن، همگون، همو، هموار، همواره، هموند، همیدون، همین، هم‌اتاق و هم‌وطن";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not guess at unknown هم phrases", () => {
  assert.equal(run("هم کتاب").diagnostics.length, 0);
});

test("suggests but does not auto-fix syntactically ambiguous spaced forms", () => {
  const input = "هم راه و هم اتاق";
  const result = run(input);
  assert.equal(byRule(result, ambiguousSpacedHamRule.id).length, 2);
  assert.equal(result.fixes.length, 0);
  assert.equal(
    byRule(result, ambiguousSpacedHamRule.id).map((item) => item.replacements[0]).join("، "),
    "همراه، هم‌اتاق"
  );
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
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "(هم اتاق)، اما همراه و هم‌اتاق!"
  );
  assert.equal(byRule(result, ambiguousSpacedHamRule.id).length, 1);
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
  assert.equal(run(input, "typing").diagnostics.length, 0);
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

test("uses a lexicon replacement when the lexicalized form is not compositional", () => {
  assert.equal(hamLexicon.hasFeature("آهنگ", "hamLexicalizedReplacement", "هماهنگ"), true);
  assert.equal(applyFixes("هم‌آهنگ", run("هم‌آهنگ").fixes), "هماهنگ");
});

test("does not match a هم-prefix after a ZWNJ inside another word", () => {
  assert.equal(byRule(run("پیش‌هم اتاق"), prefixHamRule.id).length, 0);
  assert.equal(byRule(run("پیش‌هم اتاق"), ambiguousSpacedHamRule.id).length, 0);
});


test("attributes prefix rules to the second edition without an unverified PDF URL", () => {
  for (const rule of prefixHamRules) {
    assert.equal(rule.source.title, "دستور خطّ فارسی (ویراست دوم)");
    assert.equal(rule.source.url, undefined);
    assert.equal(rule.source.locator, "ص ۴۰، بخش پیشوند «هم»");
  }
});
