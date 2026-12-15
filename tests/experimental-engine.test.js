const test = require("node:test");
const assert = require("node:assert/strict");

const { experimentalLexicon } = require("../core/data/experimental-lexicon.js");
const {
  experimentalRules,
  analyzeExperimentalText,
  applyFixes
} = require("../core/experimental-engine.js");

test("composes all rule seed lexicons with consistent unique source metadata", () => {
  const sources = experimentalLexicon.sources();
  const ids = sources.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("academy-orthography-1401"));
  assert.ok(ids.includes("academy-orthographic-dictionary"));
  assert.ok(ids.includes("legacy-project-rule"));
  assert.ok(experimentalLexicon.hasFeature("خانه", "pluralHaRequired", true));
  assert.ok(experimentalLexicon.hasFeature("توجه", "biPrefix", true));
  assert.ok(experimentalLexicon.hasFeature("به", "comparativeReplacement", "بهتر"));
  assert.ok(experimentalLexicon.hasFeature("اتاق", "hamPrefixRequired", true));
  assert.equal(experimentalLexicon.hasFeature("خانه", "finalHe", "silent"), true);
  assert.equal(experimentalLexicon.hasFeature("گره", "finalHe", "pronounced"), true);
});

test("runs all experimental rule adapters together using one composed lexicon", () => {
  const input = "می شود؛ آنزیمها؛ بی توجه؛ بزرگ تر؛ هماتاق؛ هم اتاق؛ خسته ام؛ خانه ای؛ گره ای";
  const result = analyzeExperimentalText(input, { mode: "review" });

  assert.deepEqual(
    new Set(result.diagnostics.map((item) => item.ruleId)),
    new Set([
      "fa.halfspace.mi",
      "fa.halfspace.plural-ha-required",
      "fa.halfspace.prefix-bi",
      "fa.halfspace.suffix-comparative",
      "fa.halfspace.prefix-ham",
      "fa.halfspace.prefix-ham-ambiguous",
      "fa.halfspace.verbal-suffix",
      "fa.halfspace.indefinite-ya-after-heh"
    ])
  );
  assert.equal(
    applyFixes(input, result.fixes),
    "می‌شود؛ آنزیم‌ها؛ بی‌توجه؛ بزرگ‌تر؛ هم‌اتاق؛ هم اتاق؛ خسته‌ام؛ خانه‌ای؛ گرهی"
  );
  assert.ok(result.diagnostics.some((item) =>
    item.ruleId === "fa.halfspace.prefix-ham-ambiguous" && item.autoFix === null
  ));
});

test("the experimental engine exposes a stable registry of twelve rules", () => {
  assert.equal(experimentalRules.length, 12);
  assert.equal(new Set(experimentalRules.map((rule) => rule.id)).size, 12);
});

test("supports a caller-supplied mode and settings without mutating the shared lexicon", () => {
  const input = "می شود؛ آنزیمها؛ بی توجه";
  const result = analyzeExperimentalText(input, {
    mode: "typing",
    settings: { "fa.halfspace.mi": false }
  });
  assert.equal(result.diagnostics.some((item) => item.ruleId === "fa.halfspace.mi"), false);
  assert.equal(result.diagnostics.length, 2);
  assert.ok(experimentalLexicon.hasFeature("توجه", "biPrefix", true));
});
