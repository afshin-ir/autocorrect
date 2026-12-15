const test = require("node:test");
const assert = require("node:assert/strict");

const {
  validateDiagnostic,
  normalizeDiagnostics,
  resolveFixes,
  applyFixes
} = require("../core/diagnostics.js");

function diagnostic(overrides = {}) {
  return {
    ruleId: "fa.test.rule",
    start: 0,
    end: 3,
    text: "غلط",
    severity: "error",
    message: "صورت واژه نیازمند اصلاح است.",
    replacements: ["درست"],
    source: { title: "منبع آزمون", locator: "بند ۱" },
    autoFix: { replacement: "درست", policy: "safe-only" },
    groupId: null,
    ...overrides
  };
}

test("accepts a valid ranged diagnostic", () => {
  const result = validateDiagnostic(diagnostic(), "غلط است");
  assert.equal(result.text, "غلط");
  assert.deepEqual(result.replacements, ["درست"]);
});

test("uses UTF-16 offsets for supplementary characters", () => {
  const input = "😀غلط";
  const result = validateDiagnostic(diagnostic({
    start: 2,
    end: 5
  }), input);
  assert.equal(result.text, "غلط");
});

test("rejects a range whose text does not match the source", () => {
  assert.throws(() => validateDiagnostic(diagnostic({ text: "غلت" }), "غلط است"), /does not match/);
});

test("rejects invalid offsets", () => {
  for (const range of [
    { start: -1, end: 2 },
    { start: 0.5, end: 2 },
    { start: 4, end: 3 },
    { start: 0, end: 99 }
  ]) {
    assert.throws(() => validateDiagnostic(diagnostic(range), "غلط است"));
  }
});

test("accepts a range-free warning without an automatic fix", () => {
  const result = validateDiagnostic(diagnostic({
    start: null,
    end: null,
    text: null,
    severity: "warning",
    autoFix: null,
    replacements: []
  }), "متن");
  assert.equal(result.start, null);
});

test("rejects a range-free diagnostic with an automatic fix", () => {
  assert.throws(() => validateDiagnostic(diagnostic({
    start: null,
    end: null,
    text: null
  }), "متن"), /cannot offer/);
});

test("rejects unknown severity and fix policy", () => {
  assert.throws(() => validateDiagnostic(diagnostic({ severity: "critical" }), "غلط است"));
  assert.throws(() => validateDiagnostic(diagnostic({
    autoFix: { replacement: "درست", policy: "guess" }
  }), "غلط است"));
});

test("normalizes diagnostics by position and stable rule id", () => {
  const items = [
    diagnostic({ ruleId: "z.rule", start: 4, end: 5, text: "ب" }),
    diagnostic({ ruleId: "b.rule" }),
    diagnostic({ ruleId: "a.rule" }),
    diagnostic({ ruleId: "global.rule", start: null, end: null, text: null, autoFix: null })
  ];
  const result = normalizeDiagnostics(items, "غلط است ب");
  assert.deepEqual(result.map((item) => item.ruleId), ["a.rule", "b.rule", "z.rule", "global.rule"]);
});

test("removes only exactly duplicate diagnostics", () => {
  const first = diagnostic();
  const second = diagnostic({ source: { locator: "بند ۱", title: "منبع آزمون" } });
  const result = normalizeDiagnostics([first, second, diagnostic({ ruleId: "other.rule" })], "غلط است");
  assert.equal(result.length, 2);
});

test("returns a safe non-overlapping fix", () => {
  const items = [
    diagnostic({ start: 0, end: 3, text: "غلط" }),
    diagnostic({
      ruleId: "fa.second",
      start: 4,
      end: 7,
      text: "غلط",
      autoFix: { replacement: "صحیح", policy: "safe-only" }
    })
  ];
  const { fixes, conflicts } = resolveFixes(items);
  assert.equal(fixes.length, 2);
  assert.equal(conflicts.length, 0);
  assert.equal(applyFixes("غلط غلط", fixes), "درست صحیح");
});

test("coalesces identical fixes from multiple rules", () => {
  const items = [
    diagnostic({ ruleId: "fa.rule.a" }),
    diagnostic({ ruleId: "fa.rule.b" })
  ];
  const { fixes, conflicts } = resolveFixes(items);
  assert.equal(fixes.length, 1);
  assert.deepEqual(fixes[0].ruleIds, ["fa.rule.a", "fa.rule.b"]);
  assert.equal(conflicts.length, 0);
});

test("keeps different replacements on the same range as a conflict", () => {
  const items = [
    diagnostic({ ruleId: "fa.rule.a", autoFix: { replacement: "درست", policy: "safe-only" } }),
    diagnostic({ ruleId: "fa.rule.b", autoFix: { replacement: "صحیح", policy: "safe-only" } })
  ];
  const { fixes, conflicts } = resolveFixes(items);
  assert.equal(fixes.length, 0);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].candidates.length, 2);
});

test("keeps partially overlapping fixes in one conflict group", () => {
  const items = [
    diagnostic({ start: 0, end: 3, text: "غلط" }),
    diagnostic({ ruleId: "fa.rule.b", start: 2, end: 5, text: "ط اس" })
  ];
  const { fixes, conflicts } = resolveFixes(items);
  assert.equal(fixes.length, 0);
  assert.equal(conflicts.length, 1);
});

test("allows adjacent half-open ranges", () => {
  const items = [
    diagnostic({ start: 0, end: 3, text: "غلط" }),
    diagnostic({ ruleId: "fa.rule.b", start: 3, end: 5, text: " ا" })
  ];
  const { fixes, conflicts } = resolveFixes(items);
  assert.equal(fixes.length, 2);
  assert.equal(conflicts.length, 0);
});

test("does not auto-apply explicit-only fixes without user action", () => {
  const item = diagnostic({
    autoFix: { replacement: "درست", policy: "explicit-only" }
  });
  assert.equal(resolveFixes([item]).fixes.length, 0);
  assert.equal(resolveFixes([item], { explicitRuleIds: ["fa.test.rule"] }).fixes.length, 1);
});

test("never policy cannot be auto-applied", () => {
  const item = diagnostic({
    autoFix: { replacement: "درست", policy: "never" }
  });
  assert.equal(resolveFixes([item], { explicitRuleIds: ["fa.test.rule"] }).fixes.length, 0);
});

test("applies multiple fixes from right to left", () => {
  const input = "غلط و غلط";
  const items = [
    diagnostic({ start: 0, end: 3, text: "غلط" }),
    diagnostic({ start: 6, end: 9, text: "غلط", ruleId: "fa.second" })
  ];
  const { fixes } = resolveFixes(items);
  assert.equal(applyFixes(input, fixes), "درست و درست");
});

test("rejects applying stale or overlapping fixes", () => {
  assert.throws(() => applyFixes("متن", [{
    start: 0, end: 2, text: "غلط", replacement: "درست", ruleIds: ["a"]
  }]), /does not match/);

  assert.throws(() => applyFixes("غلطمتن", [
    { start: 0, end: 3, text: "غلط", replacement: "درست", ruleIds: ["a"] },
    { start: 2, end: 5, text: "طمت", replacement: "صحیح", ruleIds: ["b"] }
  ]), /overlapping/);
});


test("rejects nested overlap even when the immediately previous fix does not overlap", () => {
  const input = "abcdefghij";
  const fixes = [
    { start: 0, end: 10, text: "abcdefghij", replacement: "A", ruleIds: ["outer"] },
    { start: 1, end: 2, text: "b", replacement: "B", ruleIds: ["inner-a"] },
    { start: 3, end: 4, text: "d", replacement: "D", ruleIds: ["inner-b"] }
  ];
  assert.throws(() => applyFixes(input, fixes), /overlapping/);
});
