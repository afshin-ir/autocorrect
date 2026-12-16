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
    "آبایی",
    "آبائی",
    "equal_preference_spelling_variants",
    24,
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
    "آب‌رسانی",
    "آبرسانی",
    "rule_based_vs_more_frequent",
    26,
    "دو صورت در یک مدخل و یک سطر چاپی آمده‌اند.",
    "راهنمای منبع می‌گوید صورت نخست مطابق قاعده و صورت دوم پربسامدتر است."
  );
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.ok(annotation.segments.every((segment) => segment.formStatus === "unknown"));
});

test("pilot: a guide-specific optional medial letter is not treated as an independent spelling form", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "الدرمبلدرم",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(و)",
      role: "omitted_medial_letter",
      targetSegmentIndices: [],
      evidenceIds: ["guide-example"],
      confidence: "high"
    }],
    evidence: [
      evidence("guide-example", "source_notation_guide", "راهنمای صفحهٔ ۲۰ نمونهٔ الدرم(و)بلدرم را برای نشان‌دادن حذف واو عطف می‌آورد.", 20, "specific-example")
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


test("pilot: آب‌گردی (گردشگری) uses a subject-field label, not a gloss", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "آب‌گردی",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(گردشگری)",
      role: "subject_field",
      targetSegmentIndices: [],
      evidenceIds: ["entry"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", "مدخل آب‌گردی (گردشگری) در صفحهٔ چاپی ۲۹ آمده و پرانتز حوزهٔ موضوعی را مشخص می‌کند.", 29)
    ]
  };
  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, true);
  assert.equal(annotation.parentheticalAnnotations[0].role, "subject_field");
});


test("pilot: grammatical category and subject field are distinct parenthetical roles", () => {
  const cases = [
    {
      headword: "بجا",
      rawText: "(صفت)",
      role: "grammatical_category",
      page: 20,
      claim: "راهنمای صفحهٔ ۲۰ بجا (صفت) را نمونهٔ مقولهٔ دستوری معرفی می‌کند."
    },
    {
      headword: "آتش‌باره",
      rawText: "(روان‌شناسی)",
      role: "subject_field",
      page: 31,
      claim: "مدخل آتش‌باره (روان‌شناسی) در صفحهٔ ۳۱ حوزهٔ تخصصی را در پرانتز مشخص می‌کند."
    },
    {
      headword: "آتش‌مرگی",
      rawText: "(زراعت)",
      role: "subject_field",
      page: 32,
      claim: "مدخل آتش‌مرگی (زراعت) در صفحهٔ ۳۲ حوزهٔ تخصصی را در پرانتز مشخص می‌کند."
    }
  ];

  const annotations = cases.map((item, index) => ({
    segments: [{
      segmentIndex: 0,
      text: item.headword,
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: `paren-${index + 1}`,
      segmentIndex: 0,
      rawText: item.rawText,
      role: item.role,
      targetSegmentIndices: [],
      evidenceIds: ["entry"],
      confidence: "high"
    }],
    evidence: [
      evidence("entry", "explicit_entry", item.claim, item.page)
    ]
  }));

  for (let index = 0; index < annotations.length; index += 1) {
    assert.equal(validateSemanticAnnotation(annotations[index]).valid, true);
    assert.equal(
      annotations[index].parentheticalAnnotations[0].role,
      cases[index].role
    );
  }

  assert.notEqual(cases[0].role, cases[1].role);
  assert.notEqual(cases[0].role, cases[2].role);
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


test("pilot: explanatory parenthetical text is distinct from a meaning or synonym", () => {
  const cases = [
    {
      text: "آب‌سپهر",
      rawText: "(= هیدروسفر)",
      role: "meaning_or_synonym",
      claim: "راهنمای صفحهٔ ۲۰ آب‌سپهر (= هیدروسفر) را نمونهٔ معنی یا مترادف معرفی می‌کند."
    },
    {
      text: "-شان",
      rawText: "(ضمیر متصل ملکی برای سوم شخص جمع)",
      role: "explanation_or_example",
      claim: "راهنمای صفحهٔ ۲۰ پس از -شان توضیحی دربارهٔ کارکرد دستوری/صرفی آن می‌آورد."
    }
  ];

  const annotations = cases.map((item) => ({
    segments: [{
      segmentIndex: 0,
      text: item.text,
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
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
  }));

  for (let index = 0; index < annotations.length; index += 1) {
    const result = validateSemanticAnnotation(annotations[index]);
    assert.equal(result.valid, true);
    assert.equal(
      annotations[index].parentheticalAnnotations[0].role,
      cases[index].role
    );
  }

  assert.notEqual(cases[0].role, cases[1].role);
  assert.notEqual(cases[1].role, "spelling_variation");
});

test("pilot: an ambiguous explanatory-looking parenthesis remains unknown without entry evidence", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "واژهٔ نمونه",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(برای نمونه)",
      role: "unknown",
      targetSegmentIndices: [],
      evidenceIds: [],
      confidence: "unassessed"
    }],
    evidence: []
  };

  assert.equal(validateSemanticAnnotation(annotation).valid, true);
  assert.equal(annotation.parentheticalAnnotations[0].role, "unknown");
});



test("pilot: lexical alternatives and spelling variations use distinct guide examples", () => {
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
        evidenceIds: ["specific-guide-example"],
        confidence: "high"
      }],
      evidence: [
        evidence(
          "specific-guide-example",
          "source_notation_guide",
          item.claim,
          20,
          "specific-example"
        )
      ]
    };

    assert.equal(validateSemanticAnnotation(annotation).valid, true, item.role);
    assert.equal(annotation.parentheticalAnnotations[0].role, item.role);
  }

  assert.notEqual(cases[0].role, cases[1].role);
});

test("pilot: a general notation rule cannot classify an individual parenthesis", () => {
  const annotation = {
    segments: [{
      segmentIndex: 0,
      text: "برای آنکه",
      role: "headword",
      formStatus: "unknown",
      evidenceIds: []
    }],
    relations: [],
    parentheticalAnnotations: [{
      groupId: "paren-1",
      segmentIndex: 0,
      rawText: "(اینکه)",
      role: "spelling_variation",
      targetSegmentIndices: [],
      evidenceIds: ["general-guide"],
      confidence: "unassessed"
    }],
    evidence: [
      evidence(
        "general-guide",
        "source_notation_guide",
        "راهنمای کتاب نقش‌های کلی نشانه‌های پرانتز را توضیح می‌دهد، اما این شاهد به این رخداد خاص اختصاص ندارد.",
        20,
        "general-convention"
      )
    ]
  };

  const result = validateSemanticAnnotation(annotation);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((item) =>
    item.path === "parentheticalAnnotations[0].evidenceIds"
  ));
});



test("pilot: omitted medial letters are distinct from spelling variations", () => {
  const cases = [
    {
      text: "اتوی بخار",
      rawText: "(ی)",
      role: "omitted_medial_letter",
      claim: "راهنمای صفحهٔ چاپی ۲۰ «اتوی (ی) بخار» را در گروه نشانه‌گذاری حذف حرف میانجی می‌آورد."
    },
    {
      text: "الدرمبلدرم",
      rawText: "(و)",
      role: "omitted_medial_letter",
      claim: "راهنمای صفحهٔ چاپی ۲۰ «الدرم(و)بلدرم» را در گروه نشانه‌گذاری حذف حرف میانجی می‌آورد."
    },
    {
      text: "است",
      rawText: "(- ست)",
      role: "spelling_variation",
      claim: "راهنمای صفحهٔ چاپی ۲۰ «است (- ست)» را نمونهٔ املای متفاوت در جمله معرفی می‌کند."
    }
  ];

  const annotations = cases.map((item, index) => ({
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
      evidenceIds: ["specific-guide-example"],
      confidence: "high"
    }],
    evidence: [
      evidence(
        "specific-guide-example",
        "source_notation_guide",
        item.claim,
        20,
        "specific-example"
      )
    ]
  }));

  for (let index = 0; index < annotations.length; index += 1) {
    assert.equal(validateSemanticAnnotation(annotations[index]).valid, true);
    assert.equal(
      annotations[index].parentheticalAnnotations[0].role,
      cases[index].role
    );
  }

  assert.equal(cases[0].role, cases[1].role);
  assert.notEqual(cases[0].role, cases[2].role);
});

