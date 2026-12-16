"use strict";

const SEGMENT_ROLES = new Set([
  "headword",
  "spelling_form",
  "morphological_form",
  "meaning_gloss",
  "cross_reference",
  "grammatical_label",
  "example",
  "unresolved"
]);

const FORM_STATUSES = new Set([
  "standard",
  "preferred",
  "accepted",
  "alias",
  "unknown"
]);

const PARENTHETICAL_ROLES = new Set([
  "meaning_or_synonym",
  "omitted_medial_letter",
  "lexical_alternative",
  "spelling_variation",
  "explanation_or_example",
  "grammatical_category",
  "subject_field",
  "unknown"
]);

const RELATION_TYPES = new Set([
  "equal_preference_spelling_variants",
  "first_spelling_form_preferred",
  "rule_based_vs_more_frequent",
  "cross_reference_to",
  "semantic_equivalence",
  "alternative_lexeme",
  "unresolved"
]);

const NOTATION_BASED_RELATIONS = new Set([
  "equal_preference_spelling_variants",
  "first_spelling_form_preferred",
  "rule_based_vs_more_frequent"
]);

const EVIDENCE_KINDS = new Set([
  "explicit_entry",
  "source_notation_guide",
  "orthography_rule",
  "bibliographic_metadata",
  "editorial_review"
]);

const EVIDENCE_STRENGTHS = new Set([
  "direct",
  "corroborating",
  "indirect",
  "unverified"
]);

const CONFIDENCE_LEVELS = new Set([
  "high",
  "medium",
  "low",
  "unassessed"
]);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateSemanticAnnotation(annotation) {
  const errors = [];
  const add = (path, message) => errors.push({ path, message });

  if (!isObject(annotation)) {
    return { valid: false, errors: [{ path: "$", message: "annotation must be an object" }] };
  }

  if (!Array.isArray(annotation.segments)) add("segments", "must be an array");
  if (!Array.isArray(annotation.relations)) add("relations", "must be an array");
  if (!Array.isArray(annotation.parentheticalAnnotations)) {
    add("parentheticalAnnotations", "must be an array");
  }
  if (!Array.isArray(annotation.evidence)) add("evidence", "must be an array");

  const segments = Array.isArray(annotation.segments) ? annotation.segments : [];
  const relations = Array.isArray(annotation.relations) ? annotation.relations : [];
  const parentheses = Array.isArray(annotation.parentheticalAnnotations)
    ? annotation.parentheticalAnnotations
    : [];
  const evidence = Array.isArray(annotation.evidence) ? annotation.evidence : [];

  const evidenceById = new Map();
  evidence.forEach((item, index) => {
    const path = `evidence[${index}]`;
    if (!isObject(item) || typeof item.evidenceId !== "string" || !item.evidenceId) {
      add(path, "must have a non-empty evidenceId");
      return;
    }
    if (evidenceById.has(item.evidenceId)) add(`${path}.evidenceId`, "must be unique");
    evidenceById.set(item.evidenceId, item);
    if (!EVIDENCE_KINDS.has(item.kind)) add(`${path}.kind`, "is not a supported evidence kind");
    if (!EVIDENCE_STRENGTHS.has(item.strength)) add(`${path}.strength`, "is not a supported evidence strength");
    if (typeof item.claim !== "string" || !item.claim.trim()) add(`${path}.claim`, "must describe the supported claim");
    if (!isObject(item.locator)) add(`${path}.locator`, "must identify where the evidence can be checked");
  });

  const validEvidenceRefs = (refs, path, required = false) => {
    if (!Array.isArray(refs)) {
      add(path, "must be an array of evidence IDs");
      return [];
    }
    if (required && refs.length === 0) add(path, "requires at least one evidence reference");
    refs.forEach((id, index) => {
      if (!evidenceById.has(id)) add(`${path}[${index}]`, "references an unknown evidenceId");
    });
    return refs;
  };

  const evidenceFor = (refs, predicate) => refs.some((id) => {
    const item = evidenceById.get(id);
    return item && item.strength === "direct" && predicate(item);
  });

  const segmentIndexes = new Set();
  segments.forEach((segment, index) => {
    const path = `segments[${index}]`;
    if (!isObject(segment)) {
      add(path, "must be an object");
      return;
    }
    if (!Number.isInteger(segment.segmentIndex) || segment.segmentIndex < 0) {
      add(`${path}.segmentIndex`, "must be a non-negative integer");
    } else if (segmentIndexes.has(segment.segmentIndex)) {
      add(`${path}.segmentIndex`, "must be unique");
    } else {
      segmentIndexes.add(segment.segmentIndex);
    }
    if (typeof segment.text !== "string") add(`${path}.text`, "must be a string");
    if (!SEGMENT_ROLES.has(segment.role)) add(`${path}.role`, "is not a supported segment role");
    if (!FORM_STATUSES.has(segment.formStatus)) add(`${path}.formStatus`, "is not a supported form status");

    const refs = validEvidenceRefs(
      segment.evidenceIds || [],
      `${path}.evidenceIds`,
      segment.formStatus === "standard"
    );
    if (segment.formStatus === "standard" && refs.length &&
      !evidenceFor(refs, (item) =>
        item.kind === "explicit_entry" || item.kind === "orthography_rule"
      )) {
      add(`${path}.evidenceIds`, "standard requires direct evidence from an explicit entry or orthography rule");
    }
  });

  const checkSegmentRefs = (refs, path, required = false) => {
    if (!Array.isArray(refs)) {
      add(path, "must be an array of segment indexes");
      return;
    }
    if (required && refs.length < 2) add(path, "must identify at least two related segments");
    refs.forEach((index, i) => {
      if (!segmentIndexes.has(index)) add(`${path}[${i}]`, "references an unknown segmentIndex");
    });
  };

  relations.forEach((relation, index) => {
    const path = `relations[${index}]`;
    if (!isObject(relation)) {
      add(path, "must be an object");
      return;
    }
    if (!RELATION_TYPES.has(relation.type)) add(`${path}.type`, "is not a supported relation type");
    checkSegmentRefs(relation.segmentIndices, `${path}.segmentIndices`, relation.type !== "unresolved");
    const refs = validEvidenceRefs(
      relation.evidenceIds || [],
      `${path}.evidenceIds`,
      relation.type !== "unresolved"
    );
    if (relation.confidence && !CONFIDENCE_LEVELS.has(relation.confidence)) {
      add(`${path}.confidence`, "is not a supported confidence level");
    }

    if (relation.type !== "unresolved" && refs.length) {
      const hasDirectEntryInterpretation = evidenceFor(refs, (item) =>
        item.kind === "explicit_entry" || item.kind === "editorial_review"
      );
      if (!hasDirectEntryInterpretation) {
        add(`${path}.evidenceIds`, "a resolved relation requires direct entry-level or editorial evidence establishing that the segments have this relation");
      }
      if (NOTATION_BASED_RELATIONS.has(relation.type) &&
        !evidenceFor(refs, (item) => item.kind === "source_notation_guide")) {
        add(`${path}.evidenceIds`, "this relation also requires direct evidence for the source's notation convention");
      }
    }
  });

  parentheses.forEach((item, index) => {
    const path = `parentheticalAnnotations[${index}]`;
    if (!isObject(item)) {
      add(path, "must be an object");
      return;
    }
    if (typeof item.groupId !== "string" || !item.groupId) add(`${path}.groupId`, "must be non-empty");
    if (!segmentIndexes.has(item.segmentIndex)) add(`${path}.segmentIndex`, "references an unknown segmentIndex");
    if (typeof item.rawText !== "string") add(`${path}.rawText`, "must preserve the raw parenthetical text");
    if (!PARENTHETICAL_ROLES.has(item.role)) add(`${path}.role`, "is not a supported parenthetical role");
    checkSegmentRefs(item.targetSegmentIndices || [], `${path}.targetSegmentIndices`);
    const refs = validEvidenceRefs(
      item.evidenceIds || [],
      `${path}.evidenceIds`,
      item.role !== "unknown"
    );
    if (item.role !== "unknown" && refs.length &&
      !evidenceFor(refs, (evidenceItem) =>
        evidenceItem.kind === "explicit_entry" ||
        evidenceItem.kind === "editorial_review" ||
        (evidenceItem.kind === "source_notation_guide" &&
          evidenceItem.scope === "specific-example")
      )) {
      add(`${path}.evidenceIds`, "a classified parenthetical role requires direct entry-level/editorial evidence, or a source-guide example explicitly identifying this exact function");
    }
    if (item.confidence && !CONFIDENCE_LEVELS.has(item.confidence)) {
      add(`${path}.confidence`, "is not a supported confidence level");
    }
  });

  return { valid: errors.length === 0, errors };
}

module.exports = {
  validateSemanticAnnotation
};
