"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const ENTRY = "core/experimental-engine.js";
const requestedOutput = process.argv[2] || "tests/firefox/fixtures/rule-engine.bundle.js";
const OUTPUT = path.resolve(ROOT, requestedOutput);
if (!OUTPUT.startsWith(ROOT + path.sep)) throw new Error("Output must remain inside repository root.");
const modules = new Map();

function resolveDependency(fromFile, specifier) {
  if (!specifier.startsWith(".")) {
    throw new Error("Browser test bundle only supports relative requires: " + specifier);
  }
  let resolved = path.resolve(path.dirname(path.join(ROOT, fromFile)), specifier);
  if (!path.extname(resolved)) resolved += ".js";
  const relative = path.relative(ROOT, resolved).split(path.sep).join("/");
  if (relative.startsWith("../") || path.isAbsolute(relative)) {
    throw new Error("Module escaped repository root: " + specifier);
  }
  return relative;
}

function collect(relativePath) {
  if (modules.has(relativePath)) return;
  const absolutePath = path.join(ROOT, relativePath);
  const source = fs.readFileSync(absolutePath, "utf8");
  modules.set(relativePath, source);

  const requires = [...source.matchAll(/require\(["']([^"']+)["']\)/gu)];
  for (const match of requires) {
    collect(resolveDependency(relativePath, match[1]));
  }
}

collect(ENTRY);

const moduleFactories = [...modules.entries()].map(([id, source]) => {
  const key = "/" + id;
  // JSON modules must assign their parsed object to module.exports; embedding
  // raw JSON as a function body would be invalid JavaScript.
  const body = id.endsWith(".json")
    ? "module.exports = " + source.trim() + ";"
    : source;
  return JSON.stringify(key) + ": function(module, exports, require) {\n" +
    body + "\n}";
}).join(",\n");

const bundle = `(function (global) {
"use strict";
const factories = {
${moduleFactories}
};
const cache = Object.create(null);

function resolve(fromId, specifier) {
  const base = fromId.slice(0, fromId.lastIndexOf("/") + 1);
  const parts = (base + specifier).split("/");
  const normalized = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") normalized.pop();
    else normalized.push(part);
  }
  let id = "/" + normalized.join("/");
  if (!id.endsWith(".js") && !id.endsWith(".json")) id += ".js";
  return id;
}

function load(id) {
  if (cache[id]) return cache[id].exports;
  const factory = factories[id];
  if (!factory) throw new Error("Missing browser test module: " + id);
  const module = { exports: {} };
  cache[id] = module;
  factory(module, module.exports, (specifier) => load(resolve(id, specifier)));
  return module.exports;
}

const engine = load("/${ENTRY}");
global.DasturkhatRuleEngine = Object.freeze({
  analyze: engine.analyzeExperimentalText,
  analyzeRule: engine.analyzeExperimentalRule,
  joinWithSuffix: engine.joinWithSuffix,
  applyFixes: engine.applyFixes,
  mapLegacyRuleSettings: engine.mapLegacyRuleSettings,
  readReviewPreferences: engine.readReviewPreferences,
  filterReviewDiagnostics: engine.filterReviewDiagnostics,
  ruleIds: Object.freeze(engine.experimentalRules.map((rule) => rule.id)),
  lexicon: Object.freeze({
    entryCount: engine.experimentalLexicon.list().length,
    sourceIds: Object.freeze(engine.experimentalLexicon.sources().map((source) => source.id))
  })
});
})(globalThis);
`;

// Fail the build immediately if a bundled module contains invalid JavaScript.
new Function(bundle);
fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, bundle, "utf8");
process.stdout.write("Built Firefox rule-engine test bundle with " + modules.size + " modules.\n");
