"use strict";

const { createRuleRegistry } = require("./rule-registry.js");
const { analyzeText } = require("./engine.js");
const { joinWithSuffix } = require("./persian-joining.js");
const { applyFixes } = require("./diagnostics.js");
const { experimentalLexicon } = require("./data/experimental-lexicon.js");
const {
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
} = require("./settings-policy.js");
const { miHalfSpaceRule } = require("./rules/halfspace-mi.js");
const { pluralHaRules } = require("./rules/plural-ha.js");
const { prefixBiRules } = require("./rules/prefix-bi.js");
const { suffixComparativeRules } = require("./rules/suffix-comparative.js");
const { prefixHamRules } = require("./rules/prefix-ham.js");
const { indefiniteYaAmbiguousRule } = require("./rules/indefinite-ya.js");
const { copulaAttachmentRule } = require("./rules/copula-attachment.js");
const { suffixGiyRule } = require("./rules/suffix-giy.js");
const { fixedCompoundsRule } = require("./rules/fixed-compounds.js");
const { numberWritingRule } = require("./rules/number-writing.js");
const { compoundFormsRule } = require("./rules/compound-forms.js");
const { compoundSuffixesRule } = require("./rules/compound-suffixes.js");
const { compoundSyntaxRule } = require("./rules/compound-syntax.js");
const { compoundConnectivesRule } = require("./rules/compound-connectives.js");
const { cultureSpellingsRule } = require("./rules/culture-spellings.js");
const { doubleWawRule } = require("./rules/double-waw.js");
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
  fixedCompoundsRule,
  numberWritingRule,
  compoundFormsRule,
  compoundSuffixesRule,
  compoundSyntaxRule,
  compoundConnectivesRule,
  cultureSpellingsRule,
  doubleWawRule,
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


function analyzeExperimentalRule(inputText, ruleId, options = {}) {
  const rule = experimentalRules.find((item) => item.id === ruleId);
  if (!rule) throw new TypeError("unknown experimental rule: " + ruleId);
  const context = {
    ...(options.context || {}),
    lexicon: options.lexicon || (options.context && options.context.lexicon) || experimentalLexicon
  };
  return analyzeText(inputText, {
    ...options,
    registry: createRuleRegistry([rule]),
    context
  });
}

module.exports = {
  experimentalRules,
  experimentalLexicon,
  experimentalRegistry,
  analyzeExperimentalText,
  analyzeExperimentalRule,
  joinWithSuffix,
  applyFixes,
  mapLegacyRuleSettings,
  readReviewPreferences,
  filterReviewDiagnostics
};
