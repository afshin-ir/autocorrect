"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createEzafeModel, normalize, tokenize, endsWithSilentHe } = require("../core/ezafe-model.js");

test("normalization matches Vajban Persian letter and diacritic folding", () => {
  assert.equal(normalize("ي ك ى خانهٔ"), "ی ک ی خانهٔ");
});

test("tokenizer preserves token offsets in UTF-16 code units", () => {
  const tokens = tokenize("😀 خانه بزرگ");
  assert.deepEqual(tokens.map(item => [item.text, item.start, item.end]), [
    ["😀", 0, 2], ["خانه", 3, 7], ["بزرگ", 8, 12]
  ]);
});

test("silent-heh detection uses conservative lexical exclusions", () => {
  assert.equal(endsWithSilentHe("خانه"), true);
  assert.equal(endsWithSilentHe("شیوه"), true);
  assert.equal(endsWithSilentHe("گره"), false);
  assert.equal(endsWithSilentHe("فرمانده"), false);
  assert.equal(endsWithSilentHe("پژوه"), false);
});

test("feature extractor exposes the expected context and feature inventory", () => {
  const model = createEzafeModel();
  const features = model.features("کتابِ خانه بزرگ است");
  assert.ok(features.includes("w0=خانه"));
  assert.ok(features.includes("w1=بزرگ"));
  assert.ok(features.includes("m1=کتاب"));
  assert.ok(features.includes("w0w1=خانه|بزرگ"));
  assert.equal(features.length, 27);
});

test("marked ezafe forms are recognized but omitted from unmarked candidates", () => {
  const model = createEzafeModel();
  const input = "خانهٔ بزرگ و خانه‌ی کوچک و خانه ی تازه";
  assert.deepEqual(model.candidates(input).map(item => item.normalizedWord), []);
  const marked = model.candidates(input, { includeMarked: true });
  assert.equal(marked.length, 3);
  assert.ok(marked.every(item => item.marked));
});

test("scoring accepts injected weights and Platt calibration without bundling weights", () => {
  const model = createEzafeModel({
    weights: { b: 1 },
    calibration: { a: 1.185, b: 0.601 }
  });
  const result = model.candidates("خانه بزرگ");
  assert.equal(result.length, 1);
  const expected = 1 / (1 + Math.exp(-(1.185 + 0.601)));
  assert.ok(Math.abs(result[0].probability - expected) < 1e-12);
});

test("scoring fails explicitly when default model use is disabled", () => {
  const model = createEzafeModel({ useDefaultModel: false });
  assert.throws(() => model.score("خانه بزرگ"), /weights have not been supplied/);
});

test("spoken and written verb tags are injectable through the existing Hazm verb lists", () => {
  const model = createEzafeModel({
    weights: {},
    presentVerbs: ["رو", "کن"],
    pastVerbs: ["رفت", "کرد"]
  });
  const features = model.features("خانه می‌رود");
  assert.ok(features.includes("w1t=V"));
});

test("bundled Vajban weights and Platt calibration score candidates by default", () => {
  const model = createEzafeModel();
  const result = model.candidates("خانه بزرگ");
  assert.equal(result.length, 1);
  assert.equal(typeof result[0].probability, "number");
  assert.ok(result[0].probability >= 0 && result[0].probability <= 1);
  assert.equal(model.score("خانه بزرگ", 0).length, 1);
});

test("bundled Hazm POS data is used by the default feature tagger", () => {
  const model = createEzafeModel();
  const features = model.features("خانه کتاب");
  assert.ok(features.includes("w1t=N,AJ,RES"));
});

const ezafeParity = require("./fixtures/ezafe-parity.json");

function sigmoid(value) {
  return 1 / (1 + Math.exp(-value));
}

test("matches upstream Vajban raw model scores on the full parity fixture", () => {
  const model = createEzafeModel();
  for (const [sentence, expected] of ezafeParity) {
    const actual = model.candidates(sentence, { includeMarked: true });
    assert.equal(actual.length, expected.length, `candidate count: ${sentence}`);
    for (let i = 0; i < expected.length; i++) {
      assert.equal(actual[i].normalizedWord, expected[i][0], `candidate word: ${sentence}`);
      assert.equal(Number(sigmoid(actual[i].rawScore).toFixed(6)), expected[i][1],
        `raw model score for ${expected[i][0]} in: ${sentence}`);
    }
  }
});
