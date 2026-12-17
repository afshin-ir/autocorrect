"use strict";

const hazmWords = require("./hazm-words.json");
const knownWords = new Set(hazmWords.words);

module.exports = {
  knownWords
};
