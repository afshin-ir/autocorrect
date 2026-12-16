"use strict";

(() => {
  const engine = globalThis.DasturkhatRuleEngine;
  const ui = globalThis.DasturkhatReviewUI;
  if (!engine || typeof engine.analyze !== "function" || !ui ||
      typeof engine.mapLegacyRuleSettings !== "function") return;

  const MAX_REVIEW_LENGTH = 20000;
  const DEBOUNCE_MS = 350;
  const timers = new WeakMap();
  let activeEditor = null;
  let policySnapshot = null;
  let policyPromise = null;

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

  async function loadPolicy() {
    if (policySnapshot) return policySnapshot;
    if (!policyPromise) {
      policyPromise = browser.storage.local.get(null).then((storage) => ({
        ruleSettings: engine.mapLegacyRuleSettings(storage),
        reviewPreferences: engine.readReviewPreferences(storage),
        preferredWordIndex: engine.createPreferredWordIndex({
          overrides: storage.preferredWordOverrides && typeof storage.preferredWordOverrides === "object" && !Array.isArray(storage.preferredWordOverrides)
            ? storage.preferredWordOverrides
            : {},
          disabled: Array.isArray(storage.preferredWordDisabled)
            ? storage.preferredWordDisabled.filter((word) => typeof word === "string")
            : [],
          customEntries: Array.isArray(storage.preferredWordCustomEntries)
            ? storage.preferredWordCustomEntries.filter((entry) =>
              entry && typeof entry === "object" && !Array.isArray(entry) &&
              typeof entry.form === "string" && entry.form.trim() && entry.form.trim().length <= 128 &&
              !/[\u0000-\u001f\u007f]/u.test(entry.form) && ["preferred", "accepted"].includes(entry.type)
            )
            : []
        })
      })).then((snapshot) => {
        policySnapshot = snapshot;
        return snapshot;
      }).catch((error) => {
        policyPromise = null;
        throw error;
      });
    }
    return policyPromise;
  }

  async function review(editor) {
    cancel(editor);
    if (!editor || !editor.isConnected || !editor.isContentEditable) return;
    const text = getReviewText(editor);
    if (text === null) {
      if (activeEditor === editor) ui.clear();
      return;
    }
    try {
      const policy = await loadPolicy();
      if (!editor.isConnected || activeEditor !== editor || getReviewText(editor) !== text) return;
      const result = engine.analyze(text, {
        mode: "review",
        settings: policy.ruleSettings,
        context: { preferredWordIndex: policy.preferredWordIndex }
      });
      const diagnostics = engine.filterReviewDiagnostics(result.diagnostics, policy.reviewPreferences)
        .filter((item) =>
          Number.isInteger(item.start) &&
          Number.isInteger(item.end) &&
          item.end > item.start &&
          typeof item.text === "string" &&
          Array.isArray(item.replacements)
        );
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
    if (editor) {
      activeEditor = editor;
      schedule(editor);
      return;
    }
    if (event.target instanceof Element && event.target.closest("#dasturkhat-review-ui-popup")) return;
    if (activeEditor) {
      cancel(activeEditor);
      ui.clear();
      activeEditor = null;
    }
  }, true);

  document.addEventListener("input", (event) => {
    const editor = editorFrom(event.target);
    if (editor) schedule(editor);
  }, true);

  if (browser.storage && browser.storage.onChanged) {
    browser.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local" || !Object.keys(changes).some((key) =>
        key.endsWith("Enabled") || key === "reviewShowSuggestions" || key === "reviewShowWarnings" ||
        key === "preferredWordOverrides" || key === "preferredWordDisabled" ||
        key === "preferredWordCustomEntries"
      )) return;
      policySnapshot = null;
      policyPromise = null;
      if (activeEditor) schedule(activeEditor);
    });
  }
})();
