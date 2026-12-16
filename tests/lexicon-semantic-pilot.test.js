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
      text: "آب‌سپهر",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(= هیدروسفر)",
      role: "meaning_or_synonym",
      targetSegmentIndices: [],
      evidenceIds: ["guide-example"],
      confidence: "high"
    }],
    evidence: [
      evidence("guide-example", "source_notation_guide", "کتاب در راهنمای خود آب‌سپهر (= هیدروسفر) را نمونهٔ معنی یا مترادف می‌آورد.", 20, "specific-example")
    ]
  };
  assert.equal(validateSemanticAnnotation(annotation).valid, true);

  annotation.evidence[0].scope = "general-convention";
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) =>
    item.path === "parentheticalAnnotations[0].evidenceIds" &&
    item.message.includes("source-guide example")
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


test("pilot: a parenthetical gloss is not treated as an alternate spelling", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "آتشپاره",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(= بسیار زرنگ)",
      role: "meaning_or_synonym",
      targetSegmentIndices: [],
      evidenceIds: ["entry"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", "مدخل آتشپاره (= بسیار زرنگ) در صفحهٔ چاپی ۳۲ ثبت شده است.", 32)
    ]
  };
  assert.equal(validateSemanticAnnotation(annotation).valid, true);
  assert.equal(annotation.segments[0].formStatus, "unknown");
});

test("pilot: a subject-field label is distinct from a grammatical category", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "آتش‌باره",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(روان‌شناسی)",
      role: "subject_field",
      targetSegmentIndices: [],
      evidenceIds: ["entry"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", "مدخل آتش‌باره (روان‌شناسی) در صفحهٔ چاپی ۳۱ ثبت شده است؛ پرانتز حوزهٔ تخصصی را مشخص می‌کند.", 31)
    ]
  };
  assert.equal(validateSemanticAnnotation(annotation).valid, true);
  assert.equal(annotation.parentheticalAnnotations[0].role, "subject_field");
});

test("pilot: two similar headwords with different parenthetical glosses remain separate entries", () => {
  const annotation = {
    segments: [
      { segmentIndex: 0, text: "آتشپاره", role: "headword", formStatus: "unknown", evidenceIds: [] },
      { segmentIndex: 1, text: "آتش پاره", role: "headword", formStatus: "unknown", evidenceIds: [] }
    ],
    relations: [{
      type: "unresolved",
      segmentIndices: [0, 1],
      evidenceIds: [],
      confidence: "unassessed"
    }],
    parentheticalAnnotations: [
      {
        groupId: "paren-1",
        segmentIndex: 0,
        rawText: "(= بسیار زرنگ)",
        role: "meaning_or_synonym",
        targetSegmentIndices: [],
        evidenceIds: ["entry-1"],
        confidence: "high"
      },
      {
        groupId: "paren-2",
        segmentIndex: 1,
        rawText: "(= پاره آتشین)",
        role: "meaning_or_synonym",
        targetSegmentIndices: [],
        evidenceIds: ["entry-2"],
        confidence: "high"
      }
    ],
    evidence: [
      evidence("entry-1", "explicit_entry", "مدخل آتشپاره (= بسیار زرنگ) در صفحهٔ چاپی ۳۲ آمده است.", 32),
      evidence("entry-2", "explicit_entry", "مدخل جداگانهٔ آتش پاره (= پاره آتشین) در صفحهٔ چاپی ۳۲ آمده است.", 32)
    ]
  };
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.equal(annotation.relations[0].type, "unresolved");
});


test("pilot: guide-only examples keep alternative, spelling, explanation and grammatical roles distinct", () => {
  const cases = [
    {
      text: "برای آنکه",
      rawText: "(اینکه)",
      role: "lexical_alternative",
      claim: "راهنمای صفحهٔ ۲۰ برای آنکه (اینکه) را نمونهٔ بدیل واژه یا ترکیب معرفی می‌کند."
    },
    {
      text: "است",
      rawText: "(- ست)",
      role: "spelling_variation",
      claim: "راهنمای صفحهٔ ۲۰ است (- ست) را نمونهٔ املای متفاوت در بافت جمله می‌آورد."
    },
    {
      text: "-شان",
      rawText: "(ضمیر متصل ملکی برای سوم شخص جمع)",
      role: "explanation_or_example",
      claim: "راهنمای صفحهٔ ۲۰ پس از -شان توضیح دستوری/کاربردی می‌آورد."
    },
    {
      text: "بجا",
      rawText: "(صفت)",
      role: "grammatical_category",
      claim: "راهنمای صفحهٔ ۲۰ بجا (صفت) را نمونهٔ مقولهٔ دستوری معرفی می‌کند."
    }
  ];

  for (const [index, item] of cases.entries()) {
    const annotation = {
      segments: [{
        segmentIndex: 0,
        text: item.text,
        role: "headword",
        formStatus: "unknown",
        evidenceIds: []
      }],
      relations: [],
      parentheticalAnnotations: [{
        groupId: `guide-${index + 1}`,
        segmentIndex: 0,
        rawText: item.rawText,
        role: item.role,
        targetSegmentIndices: [],
        evidenceIds: ["guide-example"],
        confidence: "high"
      }],
      evidence: [
        evidence("guide-example", "source_notation_guide", item.claim, 20, "specific-example")
      ]
    };
    assert.equal(validateSemanticAnnotation(annotation).valid, true, item.role);
  }
});
