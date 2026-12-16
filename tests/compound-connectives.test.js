"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const {
  compoundConnectivesRule,
  analyzeCompoundConnectives,
  ENTRIES
} = require("../core/rules/compound-connectives.js");
const { analyzeExperimentalText, experimentalRules } = require("../core/experimental-engine.js");

function run(text, mode = "review", enabled = true) {
  return analyzeText(text, {
    registry: createRuleRegistry([compoundConnectivesRule]),
    mode,
    settings: { [compoundConnectivesRule.id]: enabled }
  });
}
function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === compoundConnectivesRule.id);
}

test("contains only explicit examples from printed pages 71–73", () => {
  assert.equal(ENTRIES.length, 52);
  assert.ok(ENTRIES.every((entry) => entry.tokens.length >= 2));
});

test("normalizes the exact compound prepositions listed on printed page 71", () => {
  const input = "از جهتِ؛ از طریقِ؛ از لحاظِ؛ از نظرِ؛ بر اساسِ؛ بر حسبِ؛ بر خلافِ؛ به سببِ؛ به طورِ؛ بعد از؛ به علاوۀ؛ به وسیلۀ؛ پیش از؛ در ضمنِ؛ راجع به؛ علاوه بر؛ مبنی بر";
  const result = run(input);
  assert.equal(byRule(result).length, 17);
  assert.equal(
    applyFixes(input, result.fixes),
    "ازجهتِ؛ ازطریقِ؛ ازلحاظِ؛ ازنظرِ؛ براساسِ؛ برحسبِ؛ برخلافِ؛ به‌سببِ؛ به‌طورِ؛ بعداز؛ به‌علاوۀ؛ به‌وسیلۀ؛ پیش‌از؛ درضمنِ؛ راجع‌به؛ علاوه‌بر؛ مبنی‌بر"
  );
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۷۱")));
});

test("preserves full spaces in the explicitly listed three-part prepositions", () => {
  const input = "ازبرایخاطرِ؛ باتوجهبه";
  const result = run(input);
  assert.equal(byRule(result).length, 2);
  assert.equal(applyFixes(input, result.fixes), "از برای خاطرِ؛ با توجه به");
});

test("corrects the exact «که» conjunction examples on printed page 72", () => {
  const input = "آنجا که؛ آن گاه که؛ از آنجا که؛ از آن که؛ از این که؛ از بهر آن که؛ با آن که؛ با این که؛ بی آن که؛ چنان که؛ چون که؛ در حالی که؛ در صورتی که؛ زیرا که؛ همین که";
  const result = run(input);
  assert.equal(byRule(result).length, 15);
  assert.equal(
    applyFixes(input, result.fixes),
    "آنجاکه؛ آن‌گاه‌که؛ ازآنجاکه؛ ازآنکه؛ ازاینکه؛ ازبهرآنکه؛ باآنکه؛ بااینکه؛ بی‌آنکه؛ چنان‌که؛ چون‌که؛ درحالی‌که؛ درصورتی‌که؛ زیراکه؛ همین‌که"
  );
});

test("recognizes «همین‌که» as an explicit page 72 compound conjunction", () => {
  assert.equal(analyzeCompoundConnectives("همین‌که").length, 0);
  assert.equal(applyFixes("همینکه", run("همینکه").fixes), "همین‌که");
  assert.equal(applyFixes("همین که", run("همین که").fixes), "همین‌که");
});

test("keeps the explicit exception «بلکه» unchanged", () => {
  assert.equal(byRule(run("بلکه")).length, 0);
});

test("uses a full space between an open nominal group and «که»", () => {
  const examples = [
    ["آن گونه که", "آن‌گونه که"],
    ["این طور که", "این‌طور که"],
    ["به طوری که", "به‌طوری که"],
    ["به گونه‌ای که", "به‌گونه‌ای که"],
    ["به نحوی که", "به‌نحوی که"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.equal(result.fixes.length, 0, input);
    assert.equal(applyFixes(input, result.fixes), input, input);
    assert.equal(byRule(result)[0].replacements[0], expected, input);
  }
});

test("corrects the exact conjunction examples without «که» on printed page 73", () => {
  const input = "از این رو؛ از این گذشته؛ از سوی دیگر؛ با این همه؛ با وجود این؛ بنا بر این؛ به این ترتیب؛ به این علت؛ در ضمن؛ و گرنه";
  const result = run(input);
  assert.equal(byRule(result).length, 10);
  assert.equal(
    applyFixes(input, result.fixes),
    "ازاین‌رو؛ ازاین‌گذشته؛ ازسوی‌دیگر؛ بااین‌همه؛ باوجوداین؛ بنابراین؛ به‌این‌ترتیب؛ به‌این‌علت؛ درضمن؛ وگرنه"
  );
});

test("uses full spaces between every part of the listed conjunctions longer than three components", () => {
  const input = "به‌هر‌دلیل‌که؛ به‌هر‌سبب‌که؛ به‌هر‌علت‌که";
  const result = run(input);
  assert.equal(byRule(result).length, 3);
  assert.equal(applyFixes(input, result.fixes), "به هر دلیل که؛ به هر سبب که؛ به هر علت که");
});

test("does not generalize to unlisted prepositions or conjunctions", () => {
  const input = "از خانه؛ بر دیوار؛ به دلیل؛ با توجه؛ هرچند؛ زیرا؛ اگرچه؛ به هر نحوی که";
  assert.equal(byRule(run(input)).length, 0);
});

test("does not match a connective as a substring after a half-space", () => {
  const input = "پیش‌ازجهت";
  assert.equal(byRule(run(input)).length, 0);
});

test("preserves punctuation, emoji, diacritics and UTF-16 offsets", () => {
  const input = "😀 (از جهتِ)، اما با این همه!";
  const result = run(input);
  assert.equal(applyFixes(input, result.fixes), "😀 (ازجهتِ)، اما بااین‌همه!");
  for (const item of byRule(result)) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes and honors the compound preference", () => {
  const input = "از جهت";
  assert.equal(byRule(run(input, "typing")).length, 1);
  assert.equal(byRule(run(input, "review")).length, 1);
  assert.equal(byRule(run(input, "review", false)).length, 0);
  assert.equal(byRule(run("به طوری که", "typing")).length, 0);
  assert.equal(byRule(run("به طوری که", "review")).length, 1);
  assert.ok(experimentalRules.some((rule) => rule.id === compoundConnectivesRule.id));
  const result = analyzeExperimentalText(input, { mode: "typing" });
  assert.equal(applyFixes(input, result.fixes), "ازجهت");
});

test("attributes every report to the official book and the correct printed pages", () => {
  const result = run("از جهت؛ آن گاه که؛ از این رو");
  assert.equal(byRule(result).length, 3);
  for (const item of byRule(result)) {
    assert.equal(item.source.title, "دستور خطّ فارسی (ویراست دوم)");
    assert.equal(item.source.locator, "ص ۷۱–۷۳، فاصله‌گذاری در حروف اضافهٔ مرکب و حروف ربط مرکب");
    assert.equal(item.source.url, undefined);
  }
});
