"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateSemanticAnnotation } = require("../core/lexicon-semantic-annotation.js");

function baseAnnotation(overrides = {}) {
  return {
    entryKind: "unresolved",
    lemma: null,
    segments: [
      {
        segmentIndex: 0,
        text: "صورت الف",
        role: "unresolved",
        formStatus: "unknown",
        evidenceIds: []
      },
      {
        segmentIndex: 1,
        text: "صورت ب",
        role: "unresolved",
        formStatus: "unknown",
        evidenceIds: []
      }
    ],
    relations: [],
    parentheticalAnnotations: [],
    evidence: [],
    review: {
      status: "unreviewed",
      reviewer: null,
      reviewedAt: null,
      notes: null
    },
    ...overrides
  };
}

function directEntryEvidence() {
  return {
    evidenceId: "e1",
    kind: "explicit_entry",
    locator: { sourceRecord: "fixture:1" },
    claim: "شاهد مستقیمِ مصنوعی برای آزمون",
    strength: "direct"
  };
}

test("accepts unresolved annotations without inventing evidence", () => {
  const result = validateSemanticAnnotation(baseAnnotation());
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("requires direct normative evidence before a form can be standard", () => {
  const annotation = baseAnnotation({
    segments: [
      {
        segmentIndex: 0,
        text: "صورت الف",
        role: "headword",
        formStatus: "standard",
        evidenceIds: ["e1"]
      }
    ],
    evidence: [directEntryEvidence()]
  });
  assert.equal(validateSemanticAnnotation(annotation).valid, true);

  annotation.evidence[0].kind = "source_notation_guide";
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.message.includes("standard requires direct evidence")));
});

test("rejects a resolved relation without evidence", () => {
  const annotation = baseAnnotation({
    relations: [{
      type: "equal_preference_spelling_variants",
      segmentIndices: [0, 1],
      evidenceIds: [],
      confidence: "high"
    }]
  });
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.path === "relations[0].evidenceIds"));
});

test("accepts an unresolved relation without forcing a semantic guess", () => {
  const annotation = baseAnnotation({
    relations: [{
      type: "unresolved",
      segmentIndices: [0, 1],
      evidenceIds: [],
      confidence: "unassessed"
    }]
  });
  assert.equal(validateSemanticAnnotation(annotation).valid, true);
});

test("supports each documented parenthetical role when evidence is attached", () => {
  const roles = [
    "meaning_or_synonym",
    "omitted_medial_letter",
    "lexical_alternative",
    "spelling_variation",
    "explanation_or_example",
    "grammatical_category",
    "subject_field"
  ];
  const annotation = baseAnnotation({
    evidence: [directEntryEvidence()],
    parentheticalAnnotations: roles.map((role, index) => ({
      groupId: `paren-${index + 1}`,
      segmentIndex: 0,
      rawText: "(نمونهٔ ساختگی)",
      role,
      targetSegmentIndices: [],
      evidenceIds: ["e1"],
      confidence: "high"
    }))
  });
  assert.equal(validateSemanticAnnotation(annotation).valid, true);
});

test("keeps an ambiguous parenthetical group unknown without evidence", () => {
  const annotation = baseAnnotation({
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(متن مبهم)",
      role: "unknown",
      targetSegmentIndices: [],
      evidenceIds: [],
      confidence: "unassessed"
    }]
  });
  assert.equal(validateSemanticAnnotation(annotation).valid, true);
});

test("rejects dangling evidence and segment references", () => {
  const annotation = baseAnnotation({
    relations: [{
      type: "semantic_equivalence",
      segmentIndices: [0, 9],
      evidenceIds: ["missing"],
      confidence: "medium"
    }]
  });
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.message.includes("unknown segmentIndex")));
  assert.ok(result.errors.some((error) => error.message.includes("unknown evidenceId")));
});

test("rejects duplicate segment indexes and unknown parenthetical roles", () => {
  const annotation = baseAnnotation({
    segments: [
      { segmentIndex: 0, text: "الف", role: "headword", formStatus: "unknown", evidenceIds: [] },
      { segmentIndex: 0, text: "ب", role: "spelling_form", formStatus: "unknown", evidenceIds: [] }
    ],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(نمونه)",
      role: "invented-role",
      targetSegmentIndices: [],
      evidenceIds: []
    }]
  });
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.path === "segments[1].segmentIndex"));
  assert.ok(result.errors.some((error) => error.path === "parentheticalAnnotations[0].role"));
});
