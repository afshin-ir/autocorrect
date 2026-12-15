"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractFeatures, makeTagger } = require("../core/ezafe-model.js");

function readJsonl(name) {
  return fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8")
    .trim().split("\n").map(line => JSON.parse(line));
}

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function sigmoid(x) {
  if (x >= 0) return 1 / (1 + Math.exp(-x));
  const e = Math.exp(x);
  return e / (1 + e);
}

function fitPlatt(rows) {
  let a = 1, b = 0;
  for (let iteration = 0; iteration < 100; iteration++) {
    let ga = 0, gb = 0, haa = 1e-6, hab = 0, hbb = 1e-6;
    for (const row of rows) {
      const p = sigmoid(a * row.z + b);
      const d = p - row.y;
      const v = p * (1 - p);
      ga += d * row.z;
      gb += d;
      haa += v * row.z * row.z;
      hab += v * row.z;
      hbb += v;
    }
    const det = haa * hbb - hab * hab;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) break;
    const da = (hbb * ga - hab * gb) / det;
    const db = (haa * gb - hab * ga) / det;
    a -= da;
    b -= db;
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error("Platt fit diverged");
    if (Math.abs(da) + Math.abs(db) < 1e-8) break;
  }
  return { a, b };
}

function metrics(rows, a, b, threshold) {
  let tp = 0, fp = 0, fn = 0, tn = 0, brier = 0;
  for (const row of rows) {
    const p = sigmoid(a * row.z + b);
    const predicted = p >= threshold;
    if (predicted && row.y) tp++;
    else if (predicted) fp++;
    else if (row.y) fn++;
    else tn++;
    brier += (p - row.y) ** 2;
  }
  const precision = tp / Math.max(tp + fp, 1);
  const recall = tp / Math.max(tp + fn, 1);
  return {
    threshold,
    precision: Number(precision.toFixed(3)),
    recall: Number(recall.toFixed(3)),
    f1: Number((2 * precision * recall / Math.max(precision + recall, 1e-12)).toFixed(3)),
    tp, fp, fn, tn,
    brier: Number((brier / Math.max(rows.length, 1)).toFixed(4))
  };
}

test("held-out manually labeled ezafe contexts: threshold and calibration report", () => {
  // Reconstruct features from the labelled context using the current JS
  // extractor, as upstream calibrate.py does. This covers both written and
  // blog/forum contexts rather than relying on stale serialized features.
  const tagger = makeTagger({});
  const modelData = require("../core/data/ezafe-model.json");
  const sources = [
    ["hand-labels.jsonl", "wiki/manual"],
    ["hand-labels-blog.jsonl", "blog/manual"]
  ];
  const rows = sources.flatMap(([file, source]) =>
    readJsonl(file).map(item => {
      const tokens = item.context.trim().split(" ").filter(Boolean);
      const index = tokens.findIndex(token => token.includes("[") && token.includes("]"));
      assert.ok(index >= 0, `missing bracketed token in ${item.context}`);
      tokens[index] = tokens[index].slice(tokens[index].indexOf("[") + 1, tokens[index].indexOf("]"));
      const features = extractFeatures(tokens, index, tagger);
      return {
        z: features.reduce((sum, feature) => sum + Number(modelData.weights[feature] || 0), 0),
        y: Number(item.label),
        context: item.context,
        source
      };
    })
  );

  const train = rows.filter(row => hash(row.context) % 4 !== 0);
  const holdout = rows.filter(row => hash(row.context) % 4 === 0);
  assert.ok(train.length > 200);
  assert.ok(holdout.length > 50);
  assert.ok(holdout.some(row => row.y === 0) && holdout.some(row => row.y === 1));

  const calibration = fitPlatt(train);
  const report = [0.5, 0.7, 0.8, 0.9, 0.95].map(t => metrics(holdout, calibration.a, calibration.b, t));
  const defaultReport = [0.5, 0.7, 0.8, 0.9].map(t =>
    metrics(holdout, modelData.calibration.a, modelData.calibration.b, t));
  const brier = metrics(holdout, calibration.a, calibration.b, 0.5).brier;
  const falsePositives = holdout.filter(row => row.y === 0 &&
    sigmoid(calibration.a * row.z + calibration.b) >= 0.8).map(row => row.context);
  const falseNegatives = holdout.filter(row => row.y === 1 &&
    sigmoid(calibration.a * row.z + calibration.b) < 0.8).map(row => row.context);
  const perSource = ["wiki/manual", "blog/manual"].map(source => {
    const subset = holdout.filter(row => row.source === source);
    return {
      source,
      count: subset.length,
      positiveRate: Number((subset.reduce((sum, row) => sum + row.y, 0) / Math.max(subset.length, 1)).toFixed(3)),
      at08: metrics(subset, calibration.a, calibration.b, 0.8)
    };
  });
  console.log("\nEZAFE HELD-OUT EVALUATION (443 upstream manually labeled contexts)");
  console.log(JSON.stringify({
    total: rows.length,
    train: train.length,
    holdout: holdout.length,
    positiveRate: Number((holdout.reduce((s, r) => s + r.y, 0) / holdout.length).toFixed(3)),
    fittedPlatt: { a: Number(calibration.a.toFixed(4)), b: Number(calibration.b.toFixed(4)) },
    brier,
    thresholds: report,
    upstreamCalibrationThresholds: defaultReport,
    perSource,
    errorsAt08: { falsePositives, falseNegatives }
  }, null, 2));

  assert.ok(Number.isFinite(brier) && brier >= 0 && brier <= 1);
  assert.ok(report.every(row => Number.isFinite(row.precision) && Number.isFinite(row.recall)));
});
