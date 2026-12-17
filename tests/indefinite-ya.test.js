const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");
const start = source.indexOf("  function findHalfSpaceMatch(text) {");
const end = source.indexOf("\n  function findCorrection(text) {", start);

assert.notEqual(start, -1, "findHalfSpaceMatch must exist in content.js");
assert.notEqual(end, -1, "findHalfSpaceMatch must have a clear end boundary");

// Exercise the actual production function with unrelated correction rules disabled.
const halfSpaceSettings = {
  enabled: true,
  mi: false,
  ha: false,
  suffix: false,
  bi: false,
  comparative: false,
  ham: false,
  indefiniteYa: true,
  fixedCompounds: false
};
const findHalfSpaceMatch = new Function(
  "halfSpaceSettings",
  "yayeSpokenHehWords",
  "yaSilentHehCorrections",
  "isWordCharacter",
  "findEngineRuleCorrection",
  `${source.slice(start, end)}; return findHalfSpaceMatch;`
)(
  halfSpaceSettings,
  new Set(["گره"]),
  new Map(),
  (char) => Boolean(char && /[\p{L}\p{N}_]/u.test(char)),
  () => null
);

for (const [typed, expected] of [
  ["خانه ای", "خانه‌ای"],
  ["پروانه ای", "پروانه‌ای"],
  ["ساده ای", "ساده‌ای"],
  ["عاشقانه ای", "عاشقانه‌ای"]
]) {
  test(`joins indefinite ya after heh-final word: ${typed}`, () => {
    assert.equal(findHalfSpaceMatch(typed)?.replace, expected);
  });
}

for (const typed of ["ویتامین ای", "مرد ای", "کتاب ای", "خلأ ای"]) {
  test(`does not join indefinite ya after non-heh-final word: ${typed}`, () => {
    assert.equal(findHalfSpaceMatch(typed), null);
  });
}


test("the master official-rules switch disables legacy half-space corrections", () => {
  halfSpaceSettings.enabled = false;
  assert.equal(findHalfSpaceMatch("می روم"), null);
  halfSpaceSettings.enabled = true;
  assert.equal(findHalfSpaceMatch("خانه ای")?.replace, "خانه‌ای");
});
