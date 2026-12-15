"use strict";

const { createRuleRegistry } = require("./rule-registry.js");
const { analyzeText } = require("./engine.js");
const { applyFixes } = require("./diagnostics.js");
const { experimentalLexicon } = require("./data/experimental-lexicon.js");
const { miHalfSpaceRule } = require("./rules/halfspace-mi.js");
const { pluralHaRules } = require("./rules/plural-ha.js");
const { prefixBiRules } = require("./rules/prefix-bi.js");
const { suffixComparativeRules } = require("./rules/suffix-comparative.js");
const { prefixHamRules } = require("./rules/prefix-ham.js");
const { indefiniteYaAmbiguousRule } = require("./rules/indefinite-ya.js");
const { copulaAttachmentRule } = require("./rules/copula-attachment.js");
const { suffixGiyRule } = require("./rules/suffix-giy.js");
const { finalHeRule } = require("./rules/final-he.js");
const { ezafeHeRule } = require("./rules/ezafe-he.js");

const experimentalRules = Object.freeze([
  miHalfSpaceRule,
  ...pluralHaRules,
  ...prefixBiRules,
  ...suffixComparativeRules,
  ...prefixHamRules,
  copulaAttachmentRule,
  indefiniteYaAmbiguousRule,
  suffixGiyRule,
  finalHeRule,
  ezafeHeRule
]);
const experimentalRegistry = createRuleRegistry(experimentalRules);

function analyzeExperimentalText(inputText, options = {}) {
  const context = {
    ...(options.context || {}),
    lexicon: options.lexicon || (options.context && options.context.lexicon) || experimentalLexicon
  };
  return analyzeText(inputText, {
    ...options,
    registry: options.registry || experimentalRegistry,
    context
  });
}

module.exports = {
  experimentalRules,
  experimentalLexicon,
  experimentalRegistry,
  analyzeExperimentalText,
  applyFixes
};
