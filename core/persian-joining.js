"use strict";

// Persian letters that cannot connect to a following letter.
const NON_JOINING_FINAL_LETTERS = new Set([
  "ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و"
]);

function getFinalLetter(stem) {
  const cleanStem = String(stem ?? "").replace(/\u200c+$/u, "");
  const characters = [...cleanStem];

  // Combining marks belong to the preceding letter; they are not letters
  // that determine joining behavior themselves.
  while (characters.length && /\p{M}/u.test(characters[characters.length - 1])) {
    characters.pop();
  }

  return characters[characters.length - 1] || "";
}

function canJoinFollowingLetter(stem) {
  const finalLetter = getFinalLetter(stem);
  return Boolean(finalLetter) && !NON_JOINING_FINAL_LETTERS.has(finalLetter);
}

function joinWithSuffix(stem, suffix) {
  const cleanStem = String(stem ?? "").replace(/\u200c+$/u, "");
  if (!cleanStem) return String(suffix ?? "");
  return cleanStem + (canJoinFollowingLetter(cleanStem) ? "\u200c" : "") + String(suffix ?? "");
}

module.exports = {
  NON_JOINING_FINAL_LETTERS,
  getFinalLetter,
  canJoinFollowingLetter,
  joinWithSuffix
};
