"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateSemanticAnnotation } = require("../core/lexicon-semantic-annotation.js");

function evidence(evidenceId, kind, claim) {
  return {
    evidenceId,
    kind,
    strength: "direct",
    claim,
    locator: { sourceRecord: `fixture:${evidenceId}` }
  };
}

function annotation(overrides = {}) {
  return {
    segments: [
      { segmentIndex: 0, text: "صورت الف", role: "headword", formStatus: "unknown", evidenceIds: [] },
      { segmentIndex: 1, text: "صورت ب", role: "spelling_form", formStatus: "unknown", evidenceIds: [] }
    ],
    relations: [],
    parentheticalAnnotations: [],
    evidence: [],
    ...overrides
  };
}

test("a notation convention alone cannot prove that two segments are spelling variants", () => {
  const result = validateSemanticAnnotation(annotation({
    relations: [{
      type: "equal_preference_spelling_variants",
      segmentIndices: [0, 1],
      evidenceIds: ["notation"],
      confidence: "high"
    }],
    evidence: [
      evidence("notation", "source_notation_guide", "در صورت ضبط‌های املایی، / ترجیحی برابر را نشان می‌دهد.")
    ]
  }));

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) =>
    item.path === "relations[0].evidenceIds" &&
    item.message.includes("entry-level or editorial evidence")
  ));
});

test("a notation-based relation needs both entry-level interpretation and the notation convention", () => {
  const result = validateSemanticAnnotation(annotation({
    relations: [{
      type: "equal_preference_spelling_variants",
      segmentIndices: [0, 1],
      evidenceIds: ["entry", "notation"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", "این دو قطعه در مدخل به‌عنوان دو ضبط املایی یک واژه معرفی شده‌اند."),
      evidence("notation", "source_notation_guide", "علامت / در این کاربرد برابری ترجیح را می‌رساند.")
    ]
  }));

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("a parenthetical notation guide cannot determine the role of an individual parenthesis", () => {
  const result = validateSemanticAnnotation(annotation({
    parentheticalAnnotations: [{
      groupId: "p1",
      segmentIndex: 0,
      rawText: "(متن داخل پرانتز)",
      role: "meaning_or_synonym",
      targetSegmentIndices: [],
      evidenceIds: ["notation"],
      confidence: "medium"
    }],
    evidence: [
      evidence("notation", "source_notation_guide", "پرانتز ممکن است معنی، مثال یا توضیح را نشان دهد.")
    ]
  }));

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) =>
    item.path === "parentheticalAnnotations[0].evidenceIds" &&
    item.message.includes("entry-level or editorial evidence")
  ));
});

test("an unresolved parenthesis remains valid even when its text looks like an explanation", () => {
  const result = validateSemanticAnnotation(annotation({
    parentheticalAnnotations: [{
      groupId: "p1",
      segmentIndex: 0,
      rawText: "(= واژه‌ای دیگر)",
      role: "unknown",
      targetSegmentIndices: [],
      evidenceIds: [],
      confidence: "unassessed"
    }]
  }));

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("non-standard statuses do not silently become standard", () => {
  for (const formStatus of ["preferred", "accepted", "alias", "unknown"]) {
    const result = validateSemanticAnnotation(annotation({
      segments: [{
        segmentIndex: 0,
        text: "صورت آزمایشی",
        role: "headword",
        formStatus,
        evidenceIds: []
      }]
    }));
    assert.equal(result.valid, true, `status ${formStatus} should not require or imply standard status`);
  }
});

test("a standard form cannot be justified by bibliographic metadata", () => {
  const result = validateSemanticAnnotation(annotation({
    segments: [{
      segmentIndex: 0,
      text: "صورت آزمایشی",
      role: "headword",
      formStatus: "standard",
      evidenceIds: ["book"]
    }],
    evidence: [
      evidence("book", "bibliographic_metadata", "چاپ هفتم، ۱۳۹۴")
    ]
  }));

  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) => item.path === "segments[0].evidenceIds"));
});
