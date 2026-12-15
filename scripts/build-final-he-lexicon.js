"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const INPUT = path.join(ROOT, "third_party/tihu/tihu.demo.dict");
const OUTPUT = path.join(ROOT, "core/data/final-he-lexicon.js");
const ACADEMY_SOURCE = "academy-orthography-1401";
const TIHU_SOURCE = "tihu-persian-pronunciation-dictionary";
const SNAPSHOT = "614c2826241c9494793c6645a0917ccf9ea8fa35";

const sources = [
  {
    id: ACADEMY_SOURCE,
    title: "دستور خط فارسی (ویرایش جدید)",
    license: "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
    version: "۱۴۰۱",
    attribution: "فرهنگستان زبان و ادب فارسی"
  },
  {
    id: TIHU_SOURCE,
    title: "Tihu Persia Dictionary",
    license: "GPL-3.0-or-later",
    url: "https://github.com/tihu-nlp/tihudict/blob/" + SNAPSHOT + "/tihu.demo.dict",
    version: "v2.0 demo dictionary snapshot " + SNAPSHOT,
    attribution: "Tihu NLP؛ دادهٔ تلفظ از tihu.demo.dict و جدول واج‌ها از tihu.phones"
  }
];

const giyMappings = [
  ["بی علاقه گی", "بی‌علاقگی"],
  ["جمله گی", "جملگی"],
  ["خانه گی", "خانگی"],
  ["ویژه گی", "ویژگی"],
  ["هفته گی", "هفتگی"],
  ["همه گی", "همگی"],
  ["همیشه گی", "همیشگی"]
];

function buildEntries(raw) {
  const groups = new Map();
  const lines = raw.trim().split(/\r?\n/u);
  for (const line of lines) {
    const columns = line.split("\t");
    if (columns.length < 2) throw new Error("Malformed Tihu row: " + line);
    const form = columns[0];
    const pronunciation = columns[1].trim();
    if (!form.endsWith("ه")) continue;
    if (!groups.has(form)) groups.set(form, new Set());
    groups.get(form).add(pronunciation);
  }

  const entries = [];
  for (const [form, variants] of groups) {
    const pronunciations = [...variants].map((value) => value.split(/\s+/u));
    const endings = [...new Set(pronunciations.map((value) => value[value.length - 1]))].sort();
    const pronouncedCount = pronunciations.filter((value) => value[value.length - 1] === "h").length;
    const finalHe = pronouncedCount === pronunciations.length
      ? "pronounced"
      : pronouncedCount === 0
        ? "silent"
        : "ambiguous";
    entries.push({
      form,
      sourceId: TIHU_SOURCE,
      features: {
        finalHe,
        pronunciationCount: pronunciations.length,
        pronunciationEndings: endings.join("|")
      }
    });
  }

  entries.push({
    form: "گره",
    sourceId: ACADEMY_SOURCE,
    features: {
      finalHe: "pronounced",
      pronunciationCount: 1,
      pronunciationEndings: "academy-example"
    }
  });

  for (const [form, replacement] of giyMappings) {
    entries.push({
      form,
      sourceId: ACADEMY_SOURCE,
      features: { suffixGiyReplacement: replacement }
    });
  }

  const compareText = (left, right) => left < right ? -1 : left > right ? 1 : 0;
  entries.sort((left, right) =>
    compareText(left.form, right.form) ||
    compareText(left.sourceId, right.sourceId)
  );

  const tihuEntries = entries.filter((entry) => entry.sourceId === TIHU_SOURCE && entry.features.finalHe);
  const counts = {
    total: groups.size,
    pronounced: tihuEntries.filter((entry) => entry.features.finalHe === "pronounced").length,
    silent: tihuEntries.filter((entry) => entry.features.finalHe === "silent").length,
    ambiguous: tihuEntries.filter((entry) => entry.features.finalHe === "ambiguous").length
  };
  if (lines.length !== 2264 || counts.total !== 290 ||
      counts.pronounced !== 35 || counts.silent !== 253 || counts.ambiguous !== 2) {
    throw new Error("Unexpected Tihu snapshot statistics: " + JSON.stringify({
      rows: lines.length,
      ...counts
    }));
  }
  return entries;
}

function render(entries) {
  return `/* SPDX-License-Identifier: GPL-3.0-or-later
 * Pronunciation classifications derived from Tihu's tihu.demo.dict.
 * Orthographic examples and suffix-giy mappings are independently encoded
 * from the Academy's Dastour-e Khat (new edition), page 46.
 */
"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze(${JSON.stringify(sources, null, 2)});
const entries = Object.freeze(${JSON.stringify(entries, null, 2)});

const finalHeLexicon = createLexicon({ sources, entries });

module.exports = {
  finalHeLexicon
};
`;
}

const raw = fs.readFileSync(INPUT, "utf8");
const expected = render(buildEntries(raw));
if (process.argv.includes("--check")) {
  const actual = fs.readFileSync(OUTPUT, "utf8");
  if (actual !== expected) {
    process.stderr.write("final-he-lexicon.js is stale; run node scripts/build-final-he-lexicon.js\n");
    process.exitCode = 1;
  } else {
    process.stdout.write("Final-he lexicon is reproducible and up to date.\n");
  }
} else {
  fs.writeFileSync(OUTPUT, expected, "utf8");
  process.stdout.write("Generated final-he lexicon from Tihu pronunciation data.\n");
}
