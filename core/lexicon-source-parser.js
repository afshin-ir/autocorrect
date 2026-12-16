"use strict";

const DELIMITERS = Object.freeze([" / ", " - ", "،", "؛", ","]);
const OPEN_TO_CLOSE = Object.freeze({
  "(": ")",
  "（": "）"
});
const CLOSE_CHARACTERS = new Set(Object.values(OPEN_TO_CLOSE));
const QUOTE_TO_CLOSE = Object.freeze({
  '"': '"',
  "“": "”",
  "«": "»"
});
const CLOSING_QUOTES = new Set(Object.values(QUOTE_TO_CLOSE));
const SEPARATOR_CONVENTIONS = Object.freeze({
  " / ": "equal-preference-if-spelling-alternatives",
  "،": "first-preferred-if-spelling-alternatives",
  " - ": "rule-based-first-frequency-second-if-spelling-alternatives"
});

function scanSource(value) {
  const parts = [];
  const partRanges = [];
  const separators = [];
  const parenthetical = [];
  const issues = [];
  const stack = [];
  let quote = null;
  let start = 0;

  for (let index = 0; index < value.length;) {
    const character = value[index];

    if (quote) {
      if (character === quote) quote = null;
      index += 1;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(QUOTE_TO_CLOSE, character)) {
      quote = QUOTE_TO_CLOSE[character];
      index += 1;
      continue;
    }

    if (CLOSING_QUOTES.has(character)) {
      issues.push({
        code: "unmatched-closing-quotation",
        index
      });
      index += 1;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(OPEN_TO_CLOSE, character)) {
      stack.push({ character, start: index });
      index += 1;
      continue;
    }

    if (CLOSE_CHARACTERS.has(character)) {
      if (!stack.length) {
        issues.push({
          code: "unmatched-closing-parenthesis",
          index
        });
        index += 1;
        continue;
      }

      const opening = stack[stack.length - 1];
      if (OPEN_TO_CLOSE[opening.character] !== character) {
        issues.push({
          code: "mismatched-parenthesis",
          index,
          openingIndex: opening.start
        });
        index += 1;
        continue;
      }

      stack.pop();
      if (!stack.length) {
        parenthetical.push({
          text: value.slice(opening.start + 1, index),
          raw: value.slice(opening.start, index + 1),
          start: opening.start,
          end: index + 1
        });
      }
      index += 1;
      continue;
    }

    if (!stack.length) {
      const delimiter = DELIMITERS.find((candidate) =>
        value.startsWith(candidate, index)
      );
      if (delimiter && !(delimiter === " - " && !value.slice(start, index).trim())) {
        parts.push(value.slice(start, index));
        partRanges.push({ start, end: index });
        separators.push(delimiter);
        index += delimiter.length;
        start = index;
        continue;
      }
    }

    index += 1;
  }

  if (quote) {
    issues.push({
      code: "unmatched-opening-quotation",
      index: value.length
    });
  }

  for (const opening of stack) {
    issues.push({
      code: "unmatched-opening-parenthesis",
      index: opening.start
    });
  }

  parts.push(value.slice(start));
  partRanges.push({ start, end: value.length });

  return {
    parts,
    partRanges,
    separators,
    parenthetical,
    issues
  };
}

function parseLexiconSourceEntry(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new TypeError("source entry must be a non-empty string");
  }

  const raw = input.normalize("NFC");
  const scanned = scanSource(raw);
  const segments = scanned.parts.map((part, index) => {
    const trimmed = part.trim();
    const offset = part.indexOf(trimmed);
    const segmentStart = scanned.partRanges[index].start + (offset < 0 ? 0 : offset);
    const segmentEnd = segmentStart + trimmed.length;
    return Object.freeze({
      raw: part,
      text: trimmed,
      parenthetical: Object.freeze(
        scanned.parenthetical
          .filter((group) => group.start >= segmentStart && group.end <= segmentEnd)
          .map((group) => Object.freeze(group))
      )
    });
  });

  const issues = [...scanned.issues];
  segments.forEach((segment, index) => {
    if (!segment.text) {
      issues.push({
        code: "empty-segment",
        segmentIndex: index
      });
    }
  });

  const balancedParentheses = !issues.some((issue) =>
    issue.code.includes("parenthesis")
  );

  return Object.freeze({
    raw,
    segments: Object.freeze(segments),
    separators: Object.freeze(scanned.separators),
    separatorConventions: Object.freeze(scanned.separators.map((separator) =>
      Object.freeze({
        separator,
        convention: SEPARATOR_CONVENTIONS[separator] || "unclassified"
      })
    )),
    structure: segments.length > 1 ? "multiple-segments" : "single-segment",
    balancedParentheses,
    issues: Object.freeze(issues.map((issue) => Object.freeze(issue)))
  });
}

module.exports = {
  parseLexiconSourceEntry
};
