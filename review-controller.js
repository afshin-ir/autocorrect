"use strict";

(() => {
  const engine = globalThis.DasturkhatRuleEngine;
  const ui = globalThis.DasturkhatReviewUI;
  if (!engine || typeof engine.analyze !== "function" || !ui) return;

  const MAX_REVIEW_LENGTH = 20000;
  const DEBOUNCE_MS = 350;
  const timers = new WeakMap();
  let activeEditor = null;

  // The current DOM-to-text mapping is intentionally conservative. A single
  // block container is supported; multiple blocks and BR elements are skipped
  // until line-break offsets can be represented without ambiguity.
  function getReviewText(editor) {
    if (!editor || !editor.isConnected) return null;
    if (editor.querySelector("br")) return null;
    const blocks = editor.querySelectorAll("p,div,section,article,li,blockquote,pre,h1,h2,h3,h4,h5,h6");
    if (blocks.length > 1) return null;
    const text = editor.textContent || "";
    if (!text || text.length > MAX_REVIEW_LENGTH) return null;
    return text;
  }

  function cancel(editor) {
    const timer = timers.get(editor);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(editor);
  }

  function review(editor) {
    cancel(editor);
    if (!editor || !editor.isConnected || !editor.isContentEditable) return;
    const text = getReviewText(editor);
    if (text === null) {
      if (activeEditor === editor) ui.clear();
      return;
    }
    try {
      const result = engine.analyze(text, { mode: "review" });
      const diagnostics = result.diagnostics.filter((item) =>
        Number.isInteger(item.start) &&
        Number.isInteger(item.end) &&
        item.end > item.start &&
        typeof item.text === "string" &&
        Array.isArray(item.replacements)
      );
      activeEditor = editor;
      ui.show(editor, diagnostics);
    } catch (error) {
      // A failed experimental rule must never interfere with normal editing.
      if (activeEditor === editor) ui.clear();
    }
  }

  function schedule(editor) {
    if (!editor || !editor.isContentEditable) return;
    cancel(editor);
    const timer = setTimeout(() => review(editor), DEBOUNCE_MS);
    timers.set(editor, timer);
  }

  function editorFrom(target) {
    if (!(target instanceof Element)) return null;
    const editor = target.closest('[contenteditable="true"],[contenteditable=""]');
    return editor && editor.isContentEditable ? editor : null;
  }

  document.addEventListener("focusin", (event) => {
    const editor = editorFrom(event.target);
    if (!editor) return;
    activeEditor = editor;
    schedule(editor);
  }, true);

  document.addEventListener("input", (event) => {
    const editor = editorFrom(event.target);
    if (editor) schedule(editor);
  }, true);

  document.addEventListener("focusout", (event) => {
    const editor = editorFrom(event.target);
    if (!editor) return;
    queueMicrotask(() => {
      if (!editor.contains(document.activeElement) && activeEditor === editor) {
        cancel(editor);
        ui.clear();
        activeEditor = null;
      }
    });
  }, true);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const editor = editorFrom(event.target);
    if (editor && activeEditor === editor) ui.clear();
  }, true);
})();
