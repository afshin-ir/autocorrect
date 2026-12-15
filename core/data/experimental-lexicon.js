"use strict";

const { createLexicon } = require("../lexicon.js");
const { pluralHaLexicon } = require("./plural-ha-lexicon.js");
const { prefixBiLexicon } = require("./prefix-bi-lexicon.js");
const { comparativeLexicon } = require("./comparative-lexicon.js");
const { hamLexicon } = require("./prefix-ham-lexicon.js");
const { indefiniteYaLexicon } = require("./indefinite-ya-lexicon.js");
const { finalHeLexicon } = require("./final-he-lexicon.js");

const seedLexicons = Object.freeze([
  pluralHaLexicon,
  prefixBiLexicon,
  comparativeLexicon,
  hamLexicon,
  indefiniteYaLexicon,
  finalHeLexicon
]);

const sourcesById = new Map();
const entries = [];

for (const lexicon of seedLexicons) {
  for (const source of lexicon.sources()) {
    const existing = sourcesById.get(source.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(source)) {
      throw new TypeError("inconsistent metadata for lexicon source: " + source.id);
    }
    sourcesById.set(source.id, source);
  }
  entries.push(...lexicon.list());
}

const experimentalLexicon = createLexicon({
  sources: [...sourcesById.values()],
  entries
});

module.exports = {
  experimentalLexicon
};
