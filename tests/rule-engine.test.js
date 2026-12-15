const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText, RuleExecutionError } = require("../core/engine.js");

function makeRule(overrides = {}) {
  return {
    id: "fa.test.rule",
    category: "spelling",
    defaultEnabled: true,
    defaultSeverity: "error",
    source: { title: "منبع آزمون" },
    autoFixPolicy: "safe-only",
    analyze: () => [],
    ...overrides
  };
}

test("registers and returns rules in stable id order", () => {
  const registry = createRuleRegistry([
    makeRule({ id: "fa.z" }),
    makeRule({ id: "fa.a" })
  ]);
  assert.deepEqual(registry.list().map((rule) => rule.id), ["fa.a", "fa.z"]);
  assert.equal(registry.get("fa.a").id, "fa.a");
});

test("rejects duplicate rule ids", () => {
  const registry = createRuleRegistry([makeRule()]);
  assert.throws(() => registry.register(makeRule()), /duplicate rule id/);
});

test("validates required rule metadata and modes", () => {
  assert.throws(() => createRuleRegistry([makeRule({ defaultEnabled: "yes" })]), /defaultEnabled/);
  assert.throws(() => createRuleRegistry([makeRule({ defaultSeverity: "fatal" })]), /defaultSeverity/);
  assert.throws(() => createRuleRegistry([makeRule({ autoFixPolicy: "guess" })]), /autoFixPolicy/);
  assert.throws(() => createRuleRegistry([makeRule({ modes: ["unknown"] })]), /modes/);
  assert.throws(() => createRuleRegistry([makeRule({ analyze: null })]), /analyze/);
});

test("selects enabled rules by mode and user settings", () => {
  const registry = createRuleRegistry([
    makeRule({ id: "fa.typing", modes: ["typing"] }),
    makeRule({ id: "fa.review", modes: ["review"] }),
    makeRule({ id: "fa.disabled", defaultEnabled: false })
  ]);
  assert.deepEqual(registry.select({ mode: "typing" }).map((rule) => rule.id), ["fa.typing"]);
  assert.deepEqual(
    registry.select({ mode: "review", settings: { "fa.disabled": true } }).map((rule) => rule.id),
    ["fa.disabled", "fa.review"]
  );
  assert.deepEqual(registry.select({ mode: "review", settings: { "fa.review": false } }), []);
});

test("rejects invalid mode and non-boolean settings", () => {
  const registry = createRuleRegistry([makeRule()]);
  assert.throws(() => registry.select({ mode: "unknown" }), /mode/);
  assert.throws(() => registry.select({ settings: { "fa.test.rule": 1 } }), /boolean/);
});

test("unregisters a rule without mutating other registrations", () => {
  const registry = createRuleRegistry([makeRule()]);
  assert.equal(registry.unregister("fa.test.rule"), true);
  assert.equal(registry.unregister("fa.test.rule"), false);
  assert.equal(registry.list().length, 0);
});

test("runs rules and supplies rule metadata to diagnostics", () => {
  const registry = createRuleRegistry([
    makeRule({
      analyze: (text) => [{
        start: 0,
        end: 3,
        text: text.slice(0, 3),
        message: "صورت واژه نادرست است.",
        replacements: ["درست"],
        autoFix: { replacement: "درست", policy: "safe-only" }
      }]
    })
  ]);
  const result = analyzeText("غلط است", { registry, mode: "review" });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].ruleId, "fa.test.rule");
  assert.equal(result.diagnostics[0].severity, "error");
  assert.deepEqual(result.diagnostics[0].source, { title: "منبع آزمون" });
  assert.equal(result.fixes.length, 1);
  assert.equal(result.conflicts.length, 0);
});

test("honors disabled rules and typing/review mode selection", () => {
  let calls = 0;
  const registry = createRuleRegistry([
    makeRule({ analyze: () => { calls += 1; return []; } }),
    makeRule({ id: "fa.review.only", modes: ["review"], analyze: () => { calls += 10; return []; } })
  ]);
  analyzeText("متن", { registry, mode: "typing", settings: { "fa.test.rule": false } });
  assert.equal(calls, 0);
  analyzeText("متن", { registry, mode: "review" });
  assert.equal(calls, 11);
});

test("keeps conflicting rule proposals visible and does not auto-apply either", () => {
  const registry = createRuleRegistry([
    makeRule({
      id: "fa.first",
      analyze: () => [{
        start: 0, end: 3, text: "غلط", message: "پیشنهاد اول",
        replacements: ["درست"], autoFix: { replacement: "درست", policy: "safe-only" }
      }]
    }),
    makeRule({
      id: "fa.second",
      analyze: () => [{
        start: 0, end: 3, text: "غلط", message: "پیشنهاد دوم",
        replacements: ["صحیح"], autoFix: { replacement: "صحیح", policy: "safe-only" }
      }]
    })
  ]);
  const result = analyzeText("غلط", { registry });
  assert.equal(result.diagnostics.length, 2);
  assert.equal(result.fixes.length, 0);
  assert.equal(result.conflicts.length, 1);
});

test("requires explicit action for explicit-only rule fixes", () => {
  const registry = createRuleRegistry([
    makeRule({
      autoFixPolicy: "explicit-only",
      analyze: () => [{
        start: 0, end: 3, text: "غلط", message: "پیشنهاد",
        replacements: ["درست"], autoFix: { replacement: "درست", policy: "explicit-only" }
      }]
    })
  ]);
  assert.equal(analyzeText("غلط", { registry }).fixes.length, 0);
  assert.equal(
    analyzeText("غلط", { registry, explicitRuleIds: ["fa.test.rule"] }).fixes.length,
    1
  );
});

test("rejects a diagnostic fix policy that disagrees with its rule", () => {
  const registry = createRuleRegistry([
    makeRule({
      autoFixPolicy: "never",
      analyze: () => [{
        start: 0, end: 3, text: "غلط", message: "پیشنهاد",
        replacements: ["درست"], autoFix: { replacement: "درست", policy: "safe-only" }
      }]
    })
  ]);
  assert.throws(() => analyzeText("غلط", { registry }), RuleExecutionError);
});

test("wraps rule exceptions with the responsible rule id", () => {
  const registry = createRuleRegistry([
    makeRule({ analyze: () => { throw new Error("broken rule"); } })
  ]);
  assert.throws(
    () => analyzeText("متن", { registry }),
    (error) => error instanceof RuleExecutionError && error.ruleId === "fa.test.rule"
  );
});

test("rejects malformed rule output", () => {
  const registry = createRuleRegistry([makeRule({ analyze: () => "not an array" })]);
  assert.throws(() => analyzeText("متن", { registry }), RuleExecutionError);
});

test("does not mutate the input text", () => {
  const input = "غلط است";
  const registry = createRuleRegistry([makeRule({
    analyze: (text) => [{
      start: 0, end: 3, text: text.slice(0, 3),
      message: "پیشنهاد", replacements: []
    }]
  })]);
  analyzeText(input, { registry });
  assert.equal(input, "غلط است");
});
