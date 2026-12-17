const test = require("node:test");
const assert = require("node:assert/strict");

const { experimentalLexicon } = require("../core/data/experimental-lexicon.js");
const { mapLegacyRuleSettings } = require("../core/settings-policy.js");
const {
  experimentalRules,
  analyzeExperimentalText,
  joinWithSuffix,
  applyFixes
} = require("../core/experimental-engine.js");

test("composes all rule seed lexicons with consistent unique source metadata", () => {
  const sources = experimentalLexicon.sources();
  const ids = sources.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes("academy-orthography-1404"));
  assert.equal(ids.includes("academy-orthographic-dictionary"), false);
  assert.equal(ids.includes("legacy-project-rule"), false);
  assert.ok(ids.includes("tihu-persian-pronunciation-dictionary"));
  assert.ok(experimentalLexicon.hasFeature("خانه", "pluralHaRequired", true));
  assert.ok(experimentalLexicon.hasFeature("توجه", "biPrefix", true));
  assert.ok(experimentalLexicon.hasFeature("به", "comparativeReplacement", "بهتر"));
  assert.ok(experimentalLexicon.hasFeature("اتاق", "hamPrefixRequired", true));
  assert.equal(experimentalLexicon.hasFeature("خانه", "finalHe", "silent"), true);
  assert.equal(experimentalLexicon.hasFeature("گره", "finalHe", "pronounced"), true);
  assert.equal(experimentalLexicon.hasFeature("توجیه", "finalHe", "pronounced"), true);
  assert.equal(experimentalLexicon.hasFeature("بی علاقه گی", "suffixGiyReplacement", "بی‌علاقگی"), true);
});

test("comparative exceptions are limited to the explicit second-edition list", () => {
  const input = "به تر؛ کم تر؛ مه تر؛ بیش تر؛ که تر؛ به ترین؛ کم ترین؛ بیش ترین؛ مهترین؛ کهترین";
  const result = analyzeExperimentalText(input, { mode: "review" });

  assert.equal(
    applyFixes(input, result.fixes),
    "بهتر؛ کمتر؛ مهتر؛ بیشتر؛ کهتر؛ به‌ترین؛ کم‌ترین؛ بیش‌ترین؛ مه‌ترین؛ که‌ترین"
  );

  const attached = analyzeExperimentalText("بهترین؛ کمترین؛ بیشترین", { mode: "review" });
  assert.equal(
    applyFixes("بهترین؛ کمترین؛ بیشترین", attached.fixes),
    "به‌ترین؛ کم‌ترین؛ بیش‌ترین"
  );
});

test("bi-gharār example is attributed to the second-edition rule", () => {
  const result = analyzeExperimentalText("بی قرار", { mode: "review" });
  const diagnostic = result.diagnostics.find((item) => item.ruleId === "fa.halfspace.prefix-bi");

  assert.ok(diagnostic);
  assert.deepEqual(diagnostic.replacements, ["بی‌قرار"]);
  assert.equal(diagnostic.source.title, "دستور خطّ فارسی (ویراست دوم)");
  assert.equal(diagnostic.source.locator, "ص ۴۰، بخش فاصله‌گذاری «بی»");
});

test("runs all experimental rule adapters together using one composed lexicon", () => {
  const input = "می شود؛ آنزیمها؛ بی توجه؛ بزرگ تر؛ هماتاق؛ هم اتاق؛ خسته ام؛ خانه ای؛ گره ای؛ توجیه ای؛ روزه ای؛ بی علاقه گی";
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
      "fa.vajban.copula-attachment",
      "fa.orthography.final-he",
      "fa.halfspace.indefinite-ya-ambiguous",
      "fa.suffix.giy-lexicalized"
    ])
  );
  assert.equal(
    applyFixes(input, result.fixes),
    "می‌شود؛ آنزیم‌ها؛ بی‌توجه؛ بزرگ‌تر؛ هم‌اتاق؛ هم اتاق؛ خسته‌ام؛ خانه‌ای؛ گرهی؛ توجیهی؛ روزه ای؛ بی‌علاقگی"
  );
  assert.ok(result.diagnostics.some((item) =>
    item.ruleId === "fa.halfspace.prefix-ham-ambiguous" && item.autoFix === null
  ));
  assert.ok(result.diagnostics.some((item) =>
    item.ruleId === "fa.halfspace.indefinite-ya-ambiguous" && item.autoFix === null
  ));
  assert.equal(
    result.diagnostics.filter((item) => item.ruleId === "fa.halfspace.prefix-bi").length,
    1
  );
  assert.equal(
    result.diagnostics.filter((item) => item.ruleId === "fa.suffix.giy-lexicalized").length,
    1
  );
});

test("legacy orthography preferences cannot disable official rules", () => {
  const input = "خسته ام؛ خانه ای";
  const result = analyzeExperimentalText(input, {
    mode: "review",
    settings: mapLegacyRuleSettings({
      officialRulesEnabled: false,
      halfSpaceSuffixEnabled: false,
      yayeNakerahEnabled: false
    })
  });
  assert.equal(applyFixes(input, result.fixes), "خسته‌ام؛ خانه‌ای");
});


test("the experimental engine exposes a stable registry of twenty-two rules", () => {
  assert.equal(experimentalRules.length, 22);
  assert.equal(new Set(experimentalRules.map((rule) => rule.id)).size, 22);
  assert.ok(experimentalRules.some((rule) => rule.id === "fa.compounds.prepositions-conjunctions"));
  assert.ok(experimentalRules.some((rule) => rule.id === "fa.spellings.culture-dictionary"));
});

test("exposes the shared joining-aware formatter to the content script", () => {
  assert.equal(joinWithSuffix("دلسرد", "کننده"), "دلسردکننده");
  assert.equal(joinWithSuffix("مهمان", "کننده"), "مهمان‌کننده");
});

test("formats productive compound suffixes according to the final letter joining behavior", () => {
  const input = "مهمان کننده؛ دلسرد کننده";
  const result = analyzeExperimentalText(input, { mode: "review" });
  const diagnostics = result.diagnostics.filter((item) => item.ruleId === "fa.compounds.productive-suffixes");
  assert.equal(diagnostics.length, 2);
  assert.equal(applyFixes(input, result.fixes), "مهمان‌کننده؛ دلسردکننده");
});

test("ambiguous final-he pronunciation is review-only and never auto-applied", () => {
  const review = analyzeExperimentalText("روزه ای", { mode: "review" });
  assert.equal(
    review.diagnostics.some((item) => item.ruleId === "fa.halfspace.indefinite-ya-ambiguous"),
    true
  );
  assert.equal(review.fixes.length, 0);

  const typing = analyzeExperimentalText("روزه ای", { mode: "typing" });
  assert.equal(typing.diagnostics.length, 0);
});

test("the exact suffix-giy rule prevents a partial prefix-bi correction", () => {
  const input = "بی علاقه گی";
  const result = analyzeExperimentalText(input);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].ruleId, "fa.suffix.giy-lexicalized");
  assert.equal(applyFixes(input, result.fixes), "بی‌علاقگی");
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

test("does not warn about optional attached plural forms ending in ط and ظ", () => {
  const result = analyzeExperimentalText("ضبطها؛ لفظها", { mode: "review" });
  assert.equal(result.diagnostics.length, 0);
  assert.equal(result.fixes.length, 0);
});


test("keeps plural demonstratives with the required half-space and auto-fixes spaced forms", () => {
  for (const canonical of ["این‌ها", "آن‌ها", "این‌هایشان", "آن‌هایشان"]) {
    const result = analyzeExperimentalText(canonical, { mode: "review" });
    assert.equal(
      result.diagnostics.some((item) => item.ruleId === "fa.compounds.explicit-examples"),
      false,
      canonical + " must not be flagged as a spaced demonstrative compound"
    );
    assert.equal(result.diagnostics.length, 0, canonical + " must be accepted without diagnostics");
  }

  const input = "این ها";
  const result = analyzeExperimentalText(input, { mode: "review" });
  const spacing = result.diagnostics.filter((item) =>
    item.ruleId === "fa.halfspace.plural-ha-spacing"
  );
  assert.equal(spacing.length, 1);
  assert.deepEqual(spacing[0].replacements, ["این‌ها"]);
  assert.equal(result.fixes.length, 1);
  assert.equal(applyFixes(input, result.fixes), "این‌ها");

  const corrected = analyzeExperimentalText("این‌ها", { mode: "review" });
  assert.equal(corrected.diagnostics.length, 0);
  assert.equal(corrected.fixes.length, 0);
});
