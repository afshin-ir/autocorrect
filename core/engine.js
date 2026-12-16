"use strict";

const { normalizeDiagnostics, resolveFixes } = require("./diagnostics.js");

class RuleExecutionError extends Error {
  constructor(ruleId, cause) {
    super("Rule analysis failed: " + ruleId, { cause });
    this.name = "RuleExecutionError";
    this.ruleId = ruleId;
  }
}

function analyzeText(inputText, options = {}) {
  if (typeof inputText !== "string") throw new TypeError("inputText must be a string");
  if (!options.registry || typeof options.registry.select !== "function") {
    throw new TypeError("options.registry must be a rule registry");
  }

  const mode = options.mode ?? "review";
  const selectedRules = options.registry.select({
    mode,
    settings: options.settings ?? {}
  });
  const context = Object.freeze({ ...(options.context ?? {}), mode, settings: Object.freeze({ ...(options.context?.settings ?? {}), ...(options.settings ?? {}) }) });
  const rawDiagnostics = [];

  for (const rule of selectedRules) {
    let reports;
    try {
      reports = rule.analyze(inputText, context);
    } catch (error) {
      throw new RuleExecutionError(rule.id, error);
    }

    if (!Array.isArray(reports)) {
      throw new RuleExecutionError(
        rule.id,
        new TypeError("rule.analyze must return an array")
      );
    }

    for (const report of reports) {
      if (!report || typeof report !== "object" || Array.isArray(report)) {
        throw new RuleExecutionError(
          rule.id,
          new TypeError("each rule report must be an object")
        );
      }
      if (report.ruleId !== undefined && report.ruleId !== rule.id) {
        throw new RuleExecutionError(
          rule.id,
          new TypeError("report ruleId does not match its registered rule")
        );
      }
      if (report.autoFix && report.autoFix.policy !== rule.autoFixPolicy) {
        throw new RuleExecutionError(
          rule.id,
          new TypeError("report autoFix policy does not match the rule policy")
        );
      }

      rawDiagnostics.push({
        ...report,
        ruleId: rule.id,
        severity: report.severity ?? rule.defaultSeverity,
        source: report.source ?? rule.source ?? null
      });
    }
  }

  const diagnostics = normalizeDiagnostics(rawDiagnostics, inputText);
  const { fixes, conflicts } = resolveFixes(diagnostics, {
    explicitRuleIds: options.explicitRuleIds ?? []
  });

  return { diagnostics, fixes, conflicts };
}

module.exports = {
  analyzeText,
  RuleExecutionError
};
