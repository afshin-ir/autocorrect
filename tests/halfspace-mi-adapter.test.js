const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { miHalfSpaceRule } = require("../core/rules/halfspace-mi.js");


function legacyScan(inputText) {
  const results = [];
  const pattern = /(^|[^\p{L}\p{M}\p{N}_])(نمی|می) +([\p{L}\p{M}\u200c]+)$/u;

  for (let end = 1; end <= inputText.length; end += 1) {
    const nextCharacter = inputText.slice(end, end + 1);
    if (nextCharacter && /[\p{L}\p{N}_]/u.test(nextCharacter)) continue;
    const prefix = inputText.slice(0, end);
    const match = pattern.exec(prefix);
    if (!match) continue;

    const start = match.index + match[1].length;
    const beforeStart = inputText.slice(0, start);
    if (/(^|[^\p{L}\p{M}\p{N}_])(?:در|فرا|ور) $/u.test(beforeStart)) continue;
    const text = inputText.slice(start, end);
    const replacement = match[2] + "\u200c" + match[3];
    if (text !== replacement) results.push({ start, end, text, replacement });
  }

  return results;
}

function run(text, mode = "review") {
  const registry = createRuleRegistry([miHalfSpaceRule]);
  return analyzeText(text, { registry, mode });
}

test("reports the existing می rule with an exact UTF-16 range", () => {
  const input = "امروز می شود بهتر نوشت.";
  const result = run(input);
  assert.equal(result.diagnostics.length, 1);
  const item = result.diagnostics[0];
  assert.equal(input.slice(item.start, item.end), "می شود");
  assert.equal(item.text, "می شود");
  assert.deepEqual(item.replacements, ["می‌شود"]);
  assert.equal(item.autoFix.policy, "safe-only");
  assert.equal(item.ruleId, "fa.halfspace.mi");
  assert.equal(applyFixes(input, result.fixes), "امروز می‌شود بهتر نوشت.");
});

test("recognizes نمی with the same half-space behavior", () => {
  const result = run("او نمی رود.");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].text, "نمی رود");
  assert.equal(result.fixes[0].replacement, "نمی‌رود");
});

test("covers the printed همی‌گوید example but preserves emphatic همی", () => {
  const prefixForm = run("در متن کهن همی گوید.");
  assert.equal(prefixForm.diagnostics.length, 1);
  assert.equal(prefixForm.diagnostics[0].text, "همی گوید");
  assert.equal(prefixForm.fixes[0].replacement, "همی‌گوید");

  for (const emphatic of ["همی نیست اندر دوزخ", "لعل‌تر آید همی که بر نادیدن او"]) {
    const result = run(emphatic);
    assert.equal(result.diagnostics.length, 0, emphatic);
    assert.equal(result.fixes.length, 0, emphatic);
  }
});

test("uses the printed second-edition page range for می and همی", () => {
  assert.equal(miHalfSpaceRule.source.locator, "ص ۴۰، بخش پیشوندهای «می» و «همی»");
});

test("finds multiple occurrences in a full review text", () => {
  const input = "می شود و نمی رود؛ سپس می نویسد.";
  const result = run(input);
  assert.deepEqual(
    result.diagnostics.map((item) => item.text),
    ["می شود", "نمی رود", "می نویسد"]
  );
  assert.equal(
    applyFixes(input, result.fixes),
    "می‌شود و نمی‌رود؛ سپس می‌نویسد."
  );
});

test("does not partially correct می inside listed prefixed-verb constructions", () => {
  for (const input of ["در می گرفت", "در نمی گرفت", "فرا می گیرد", "ور می آید", "ور نمی آید"]) {
    const result = run(input);
    assert.equal(result.diagnostics.length, 0, input);
    assert.equal(result.fixes.length, 0, input);
  }
  assert.equal(applyFixes("امروز می شود", run("امروز می شود").fixes), "امروز می‌شود");
});

test("does not report already-canonical half-spaced forms", () => {
  const result = run("می‌شود و نمی‌رود.");
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});

test("preserves punctuation and surrounding text outside the diagnostic range", () => {
  const input = "(می شود)، اما نمی رود!";
  const result = run(input);
  assert.deepEqual(result.diagnostics.map((item) => item.text), ["می شود", "نمی رود"]);
  assert.equal(applyFixes(input, result.fixes), "(می‌شود)، اما نمی‌رود!");
});

test("matches the legacy boundary rule, including ZWNJ as a boundary", () => {
  const zwnjInput = "کلمه‌می شود";
  const zwnjResult = run(zwnjInput);
  assert.equal(zwnjResult.diagnostics.length, 1);
  assert.equal(zwnjResult.diagnostics[0].text, "می شود");
  assert.equal(applyFixes(zwnjInput, zwnjResult.fixes), "کلمه‌می‌شود");

  for (const input of ["کلمهمی شود", "کلمه_می شود", "می\u00a0شود", "می\nشود"]) {
    assert.equal(run(input).diagnostics.length, 0, input);
  }
});

test("uses UTF-16 offsets correctly after supplementary characters", () => {
  const input = "😀 می شود";
  const result = run(input);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(input.slice(result.diagnostics[0].start, result.diagnostics[0].end), "می شود");
});

test("is available in both typing and review modes without changing text", () => {
  const input = "می شود";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "می شود");
});

test("honors the registry setting when the rule is disabled", () => {
  const registry = createRuleRegistry([miHalfSpaceRule]);
  const result = analyzeText("می شود", {
    registry,
    mode: "review",
    settings: { "fa.halfspace.mi": false }
  });
  assert.equal(result.diagnostics.length, 0);
});


test("matches the legacy typing detector across a representative corpus", () => {
  const corpus = [
    "می شود",
    "نمی رود.",
    "امروز می شود بهتر نوشت.",
    "می شود و نمی رود؛ سپس می نویسد.",
    "در می گرفت، فرا می گیرد، ور می آید",
    "(می شود)، اما نمی رود!",
    "کلمه‌می شود",
    "کلمهمی شود",
    "کلمه_می شود",
    "می\u00a0شود",
    "می\nشود",
    "می‌شود",
    "😀 می شود"
  ];

  for (const input of corpus) {
    const expected = legacyScan(input);
    const actual = run(input).diagnostics.map((item) => ({
      start: item.start,
      end: item.end,
      text: item.text,
      replacement: item.replacements[0]
    }));
    assert.deepEqual(actual, expected, input);
  }
});

test("returns only diagnostics and fix plans; it never mutates the input", () => {
  const input = "می شود";
  const result = run(input);
  assert.equal(input, "می شود");
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.fixes.length, 1);
});
