"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getFinalLetter,
  canJoinFollowingLetter,
  joinWithSuffix
} = require("../core/persian-joining.js");

test("recognizes Persian letters that cannot connect to a following letter", () => {
  for (const letter of ["ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و"]) {
    assert.equal(canJoinFollowingLetter(letter), false, letter);
  }
});

test("recognizes Persian letters that can connect to a following letter", () => {
  for (const letter of ["ب", "پ", "ت", "ج", "چ", "س", "ش", "ع", "ف", "ک", "گ", "ل", "م", "ن", "ه", "ی"]) {
    assert.equal(canJoinFollowingLetter(letter), true, letter);
  }
});

test("ignores trailing ZWNJ and combining marks when finding the final letter", () => {
  assert.equal(getFinalLetter("مهمان‌"), "ن");
  assert.equal(getFinalLetter("دَ"), "د");
  assert.equal(canJoinFollowingLetter("دَ"), false);
  assert.equal(canJoinFollowingLetter("مهمان\u0650"), true);
});

test("joins suffixes directly after non-joining final letters", () => {
  assert.equal(joinWithSuffix("دلسرد", "کننده"), "دلسردکننده");
  assert.equal(joinWithSuffix("زیبا", "تر"), "زیباتر");
});

test("inserts ZWNJ after letters that can connect to the following letter", () => {
  assert.equal(joinWithSuffix("مهمان", "کننده"), "مهمان‌کننده");
  assert.equal(joinWithSuffix("اخلال", "کننده"), "اخلال‌کننده");
  assert.equal(joinWithSuffix("یاری", "دهنده"), "یاری‌دهنده");
  assert.equal(joinWithSuffix("بزرگ", "تر"), "بزرگ‌تر");
});

test("normalizes an existing trailing ZWNJ instead of duplicating it", () => {
  assert.equal(joinWithSuffix("مهمان‌", "کننده"), "مهمان‌کننده");
  assert.equal(joinWithSuffix("دلسرد‌", "کننده"), "دلسردکننده");
});
