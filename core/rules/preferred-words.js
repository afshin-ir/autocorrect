"use strict";

const {
  findPreferredWordDiagnostics
} = require("../preferred-words.js");

const SOURCE = Object.freeze({
  title: "فرهنگ املایی خط فارسی"
});

const preferredWordsRule = Object.freeze({
  id: "fa.lexicon.preferred-words",
  category: "lexicon",
  defaultEnabled: false,
  defaultSeverity: "suggestion",
  source: SOURCE,
  autoFixPolicy: "never",
  modes: Object.freeze(["review"]),
  analyze(inputText, context = {}) {
    if (!context.preferredWordIndex) return [];
    return findPreferredWordDiagnostics(inputText, context.preferredWordIndex);
  }
});

module.exports = {
  preferredWordsRule
};
