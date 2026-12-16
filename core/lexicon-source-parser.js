"use strict";

const DELIMITERS = Object.freeze([" / ", " - ", "،", "؛", ","]);

function splitTopLevel(value) {
  const parts = [];
  const separators = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < value.length;) {
    const character = value[index];
    if (character === "(" || character === "（") {
      depth += 1;
      index += 1;
      continue;
    }
    if (character === ")" || character === "）") {
      depth = Math.max(0, depth - 1);
      index += 1;
      continue;
    }

    if (depth === 0) {
      const delimiter = DELIMITERS.find((candidate) =>
        value.startsWith(candidate, index)
      );
      if (delimiter) {
        parts.push(value.slice(start, index));
        separators.push(delimiter);
        index += delimiter.length;
        start = index;
        continue;
      }
    }
    index += 1;
  }

  parts.push(value.slice(start));
  return { parts, separators };
}

function collectParentheticalGroups(value) {
  const groups = [];
  const stack = [];
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === "(" || character === "（") {
      stack.push({ start: index, open: character });
    } else if ((character === ")" || character === "）") && stack.length) {
      const opening = stack.pop();
      if (!stack.length) {
        groups.push({
          text: value.slice(opening.start + 1, index),
          raw: value.slice(opening.start, index + 1),
          start: opening.start,
          end: index + 1
        });
      }
    }
  }
  return groups;
}

function parseLexiconSourceEntry(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new TypeError("source entry must be a non-empty string");
  }

  const raw = input.normalize("NFC");
  const { parts, separators } = splitTopLevel(raw);
  const segments = parts.map((part) => {
    const trimmed = part.trim();
    return Object.freeze({
      raw: part,
      text: trimmed,
      parenthetical: Object.freeze(collectParentheticalGroups(trimmed))
    });
  });

  return Object.freeze({
    raw,
    segments: Object.freeze(segments),
    separators: Object.freeze(separators),
    structure: segments.length > 1 ? "multiple-segments" : "single-segment",
    balancedParentheses: (() => {
      let depth = 0;
      for (const character of raw) {
        if (character === "(" || character === "（") depth += 1;
        if (character === ")" || character === "）") depth -= 1;
        if (depth < 0) return false;
      }
      return depth === 0;
    })()
  });
}

module.exports = {
  parseLexiconSourceEntry
};
