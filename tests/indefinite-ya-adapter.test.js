const test = require("node:test");
const assert = require("node:assert/strict");

const { createLexicon } = require("../core/lexicon.js");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { indefiniteYaLexicon } = require("../core/data/indefinite-ya-lexicon.js");
const { indefiniteYaAfterHehRule } = require("../core/rules/indefinite-ya.js");

function run(inputText, mode = "review", enabled = true, lexicon = indefiniteYaLexicon) {
  return analyzeText(inputText, {
    registry: createRuleRegistry([indefiniteYaAfterHehRule]),
    mode,
    settings: { [indefiniteYaAfterHehRule.id]: enabled },
    context: { lexicon }
  });
}

test("uses Academy examples to distinguish silent and pronounced final heh", () => {
  const input = "خانه ای و گره ای";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["خانه ای", "گره ای"]);
  assert.equal(applyFixes(input, result.fixes), "خانه‌ای و گرهی");
});

test("preserves punctuation and multiple occurrences in a full text", () => {
  const input = "(خانه ای)، سپس گره ای!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "(خانه‌ای)، سپس گرهی!");
  assert.equal(result.diagnostics.length, 2);
});

test("does not guess for an unlisted word ending in heh", () => {
  const input = "کلبه ای";
  assert.equal(run(input).diagnostics.length, 0);
});

test("does not guess when lexical sources disagree about final heh", () => {
  const conflict = createLexicon({
    sources: [
      {
        id: "source-a",
        title: "Source A",
        license: "Research-only",
        url: null
      },
      {
        id: "source-b",
        title: "Source B",
        license: "Research-only",
        url: null
      }
    ],
    entries: [
      { form: "کلبه", sourceId: "source-a", features: { finalHe: "silent" } },
      { form: "کلبه", sourceId: "source-b", features: { finalHe: "pronounced" } }
    ]
  });
  assert.equal(run("کلبه ای", "review", true, conflict).diagnostics.length, 0);
});

test("does not change already canonical forms or other final letters", () => {
  const input = "خانه‌ای، گرهی، کتاب ای، خانه‌ ای";
  assert.equal(run(input).diagnostics.length, 0);
});

test("uses exact UTF-16 offsets after supplementary characters", () => {
  const input = "😀 خانه ای؛ گره ای";
  const result = run(input);
  for (const item of result.diagnostics) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes without mutating input", () => {
  const input = "خانه ای";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "خانه ای");
});

test("honors the registry setting when disabled", () => {
  assert.equal(run("خانه ای", "review", false).diagnostics.length, 0);
});

test("uses the current Academy orthography as its source", () => {
  const item = run("خانه ای").diagnostics[0];
  assert.equal(item.source.title, "دستور خط فارسی (ویرایش جدید)");
  assert.match(item.source.locator, /ص ۴۶/u);
  assert.equal(item.autoFix.policy, "safe-only");
});
