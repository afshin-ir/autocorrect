"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { validateSemanticAnnotation } = require("../core/lexicon-semantic-annotation.js");

function evidence(evidenceId, kind, claim, printedPage, scope = null) {
  return {
    evidenceId,
    kind,
    strength: "direct",
    claim,
    locator: {
      printedPage,
      sourceRecord: `pilot:${evidenceId}`
    },
    ...(scope ? { scope } : {})
  };
}

function twoFormAnnotation(left, right, relationType, entryPage, entryClaim, conventionClaim) {
  return {
    segments: [
      { segmentIndex: 0, text: left, role: "headword", formStatus: "unknown", evidenceIds: [] },
      { segmentIndex: 1, text: right, role: "spelling_form", formStatus: "unknown", evidenceIds: [] }
    ],
    relations: [{
      type: relationType,
      segmentIndices: [0, 1],
      evidenceIds: ["entry", "convention"],
      confidence: "high"
    }],
    parentheticalAnnotations: [],
    evidence: [
      evidence("entry", "explicit_entry", entryClaim, entryPage),
      evidence("convention", "source_notation_guide", conventionClaim, 20)
    ]
  };
}

test("pilot: slash records equal-preference spellings without assigning standard status", () => {
  const annotation = twoFormAnnotation(
    "آب‌آلویی",
    "آب‌آلوئی",
    "equal_preference_spelling_variants",
    23,
    "دو صورت در یک مدخل و یک سطر چاپی آمده‌اند.",
    "راهنمای منبع می‌گوید / میان دو ضبط املاییِ بی‌برتری ترجیحی قرار می‌گیرد."
  );
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.ok(annotation.segments.every((segment) => segment.formStatus === "unknown"));
});

test("pilot: comma records first-form preference without declaring the second form an error", () => {
  const annotation = twoFormAnnotation(
    "آب‌چال",
    "آبچال",
    "first_spelling_form_preferred",
    25,
    "دو صورت در یک مدخل و یک سطر چاپی آمده‌اند.",
    "راهنمای منبع می‌گوید ضبط نخستِ جداشده با ویرگول مرجّح است."
  );
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.ok(annotation.segments.every((segment) => segment.formStatus === "unknown"));
});

test("pilot: spaced hyphen records rule-based versus more frequent form", () => {
  const annotation = twoFormAnnotation(
    "آب‌پوش",
    "آبپوش",
    "rule_based_vs_more_frequent",
    24,
    "دو صورت در یک مدخل و یک سطر چاپی آمده‌اند.",
    "راهنمای منبع می‌گوید صورت نخست مطابق قاعده و صورت دوم پربسامدتر است."
  );
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.ok(annotation.segments.every((segment) => segment.formStatus === "unknown"));
});

test("pilot: parenthetical medial-letter notation is annotated separately from spelling status", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "آب‌آزما",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(ی)",
      role: "omitted_medial_letter",
      targetSegmentIndices: [],
      evidenceIds: ["entry", "convention"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", "صورت آب‌آزما(ی) با حرف ی داخل پرانتز در مدخل ثبت شده است.", 23),
      evidence("convention", "source_notation_guide", "راهنمای منبع کاربرد پرانتز برای حذف حرف میانجی را توضیح می‌دهد.", 20)
    ]
  };
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.equal(annotation.segments[0].formStatus, "unknown");
});

test("pilot: the guide's parenthetical synonym example is not generalized to every equals sign", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "آبدارک",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(= دم‌جنبانک)",
      role: "meaning_or_synonym",
      targetSegmentIndices: [],
      evidenceIds: ["guide-example"],
      confidence: "high"
    }],
    evidence: [
      evidence("guide-example", "source_notation_guide", "کتاب در مثال راهنمای خود آبدارک (= دم‌جنبانک) را برای معنی یا مترادف می‌آورد.", 20, "specific-example")
    ]
  };
  assert.equal(validateSemanticAnnotation(annotation).valid, true);

  annotation.evidence[0].scope = "general-convention";
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) =>
    item.path === "parentheticalAnnotations[0].evidenceIds" &&
    item.message.includes("entry-level or editorial evidence")
  ));
});

test("pilot: similar adjacent forms are not merged without a shared entry relation", () => {
  const annotation = {
    segments: [
      { segmentIndex: 0, text: "آب‌بَر", role: "headword", formStatus: "unknown", evidenceIds: [] },
      { segmentIndex: 1, text: "آب‌بُر", role: "headword", formStatus: "unknown", evidenceIds: [] }
    ],
    relations: [{
      type: "unresolved",
      segmentIndices: [0, 1],
      evidenceIds: [],
      confidence: "unassessed"
    }],
    parentheticalAnnotations: [],
    evidence: []
  };
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.equal(annotation.relations[0].type, "unresolved");
});
