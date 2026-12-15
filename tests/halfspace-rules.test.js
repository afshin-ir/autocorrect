const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");

function extractFunction(name, from = 0) {
  const marker = \`  function \${name}(\`;
  const start = source.indexOf(marker, from);
  assert.notEqual(start, -1, \`\${name} must exist in content.js\`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = open; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === "\`") {
      quote = char;
      continue;
    }
    if (char === "{") depth++;
    if (char === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(\`Could not find the end of \${name}\`);
}

const constantsStart = source.indexOf("  const halfSpaceSettings =");
const constantsEnd = source.indexOf("  browser.runtime.sendMessage", constantsStart);
const matcherStart = source.indexOf("  function findHalfSpaceMatch(text) {");
const matcherEnd = source.indexOf("\\n  function normalizePreferredKey", matcherStart);

assert.notEqual(constantsStart, -1, "half-space rule data must exist");
assert.notEqual(constantsEnd, -1, "half-space rule data must have a clear boundary");
assert.notEqual(matcherStart, -1, "findHalfSpaceMatch must exist");
assert.notEqual(matcherEnd, -1, "findHalfSpaceMatch must have a clear end boundary");

const ruleData = source.slice(constantsStart, constantsEnd);
const helpers = [
  extractFunction("isWordCharacter"),
  extractFunction("formatComparative")
].join("\\n");
const matcher = source.slice(matcherStart, matcherEnd);

function createMatcher(overrides = {}) {
  const settings = {
    mi: true, ha: true, suffix: true, bi: true,
    comparative: true, ham: true, indefiniteYa: true,
    fixedCompounds: true, ...overrides
  };
  return new Function("settings", \`
    \${ruleData.replace("const halfSpaceSettings =", "const halfSpaceSettings =")}
    Object.assign(halfSpaceSettings, settings);
    \${helpers}
    \${matcher}
    return findHalfSpaceMatch;
  \`)(settings);
}

const cases = [
  ["mi / spaced form", "می روم", "می‌روم", { mi: true }],
  ["mi / negative form", "نمی نویسم", "نمی‌نویسم", { mi: true }],
  ["mi / already canonical", "می‌روم", null, { mi: true }],
  ["plural ha", "کتاب ها", "کتاب‌ها", { ha: true }],
  ["plural ha / attached form", "کتابها", "کتاب‌ها", { ha: true }],
  ["plural ha / pronoun suffix", "کتاب هایمان", "کتاب‌هایمان", { ha: true }],
  ["plural ha / exception", "تنها ها", null, { ha: true }],
  ["bi / spaced form", "بی توجه", "بی‌توجه", { bi: true }],
  ["bi / known joined form", "بیتوجه", "بی‌توجه", { bi: true }],
  ["bi / lexical exception", "بی دل", "بی‌دل", { bi: true }],
  ["bi / preposition", "بی هیچ", null, { bi: true }],
  ["comparative / spaced form", "بزرگ تر", "بزرگ‌تر", { comparative: true }],
  ["comparative / non-joining final letter", "زیبا تر", "زیباتر", { comparative: true }],
  ["comparative / lexical exception", "بیش تر", "بیشتر", { comparative: true }],
  ["comparative / ambiguous stem", "کلان تر", null, { comparative: true }],
  ["superlative / spaced form", "زیبا ترین", "زیباترین", { comparative: true }],
  ["ham / spaced compound", "هم بازی", "هم‌بازی", { ham: true }],
  ["ham / attached compound", "همبازی", "هم‌بازی", { ham: true }],
  ["ham / lexical exception", "همراه", null, { ham: true }],
  ["indefinite ya / silent heh", "خانه ای", "خانه‌ای", { indefiniteYa: true }],
  ["indefinite ya / spoken heh", "گره ای", "گرهی", { indefiniteYa: true }],
  ["indefinite ya / non-heh ending", "کتاب ای", null, { indefiniteYa: true }],
  ["indefinite ya / exact lexical correction", "خانه گی", "خانگی", { indefiniteYa: true }],
  ["verbal suffix / spaced form", "رفته ام", "رفته‌ام", { suffix: true }],
  ["verbal suffix / already canonical", "رفته‌ام", null, { suffix: true }],
  ["fixed compound / spaced form", "این طور", "این‌طور", { fixedCompounds: true }],
  ["fixed compound / attached form", "اینطور", "این‌طور", { fixedCompounds: true }],
  ["fixed compound / lexicalized form", "هر کدام", "هرکدام", { fixedCompounds: true }]
];

for (const [label, typed, expected, enabled] of cases) {
  test(label, () => {
    const match = createMatcher(enabled)(typed);
    assert.equal(match?.replace ?? null, expected);
    if (match) {
      assert.equal(match.start, 0);
      assert.equal(match.end, typed.length);
    }
  });
}

const disabledCases = [
  ["mi", "می روم", { mi: false }],
  ["ha", "کتاب ها", { ha: false }],
  ["bi", "بی توجه", { bi: false }],
  ["comparative", "بزرگ تر", { comparative: false }],
  ["ham", "هم بازی", { ham: false }],
  ["indefinite ya", "خانه ای", { indefiniteYa: false }],
  ["verbal suffix", "رفته ام", { suffix: false }],
  ["fixed compounds", "این طور", { fixedCompounds: false }]
];

for (const [label, typed, settings] of disabledCases) {
  test(\`respects disabled setting: \${label}\`, () => {
    assert.equal(createMatcher(settings)(typed), null);
  });
}

test("does not match inside a larger preceding word", () => {
  assert.equal(createMatcher()("کتابخانه ها")?.replace ?? null, "کتابخانه‌ها");
});

test("preserves text before the matched word", () => {
  const typed = "این کتاب ها";
  const match = createMatcher()(typed);
  assert.deepEqual(match, {
    start: 4,
    end: typed.length,
    replace: "کتاب‌ها"
  });
});
