(() => {
  "use strict";

  // Review-only decorations. This module never changes editor text unless the
  // user explicitly chooses a replacement in the suggestion popover.
  const GLOBAL_KEY = "DasturkhatReviewUI";
  if (globalThis[GLOBAL_KEY]) return;

  const STYLE_ID = "dasturkhat-review-ui-style";
  const POPUP_ID = "dasturkhat-review-ui-popup";
  const HIGHLIGHT_NAMES = {
    error: "dasturkhat-review-error",
    warning: "dasturkhat-review-warning",
    suggestion: "dasturkhat-review-suggestion"
  };

  let activeEditor = null;
  let activeDiagnostics = [];
  let activeRanges = [];
  let popup = null;
  let ignored = [];
  let lastEditorText = null;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "::highlight(dasturkhat-review-error){text-decoration: underline wavy #d93025;text-decoration-thickness:1.5px}",
      "::highlight(dasturkhat-review-warning){text-decoration: underline wavy #d99b18;text-decoration-thickness:1.5px}",
      "::highlight(dasturkhat-review-suggestion){text-decoration: underline wavy #2878c8;text-decoration-thickness:1.5px}",
      "#" + POPUP_ID + "{position:fixed;z-index:2147483647;max-width:min(360px,calc(100vw - 24px));min-width:230px;box-sizing:border-box;padding:12px;border:1px solid #c8c8c8;border-radius:10px;background:Canvas;color:CanvasText;box-shadow:0 5px 24px #0003;font:14px/1.65 system-ui,sans-serif;direction:rtl;text-align:right}",
      "#" + POPUP_ID + " .dru-title{font-weight:700;margin:0 0 6px}",
      "#" + POPUP_ID + " .dru-message{margin:0 0 8px;white-space:normal}",
      "#" + POPUP_ID + " .dru-proposed-text{color:#218653;font-weight:600}",
      "#" + POPUP_ID + " .dru-replacement{display:block;width:100%;margin:5px 0;padding:6px 9px;border:1px solid #b8c8d8;border-radius:7px;background:transparent;color:inherit;text-align:right;cursor:pointer;font:inherit}",
      "#" + POPUP_ID + " .dru-actions{display:flex;gap:8px;margin-top:8px}",
      "#" + POPUP_ID + " button{font:inherit;cursor:pointer}",
      "#" + POPUP_ID + " .dru-primary{border:1px solid #2878c8;border-radius:7px;background:#2878c8;color:white;padding:6px 12px}",
      "#" + POPUP_ID + " .dru-primary:disabled{opacity:.5;cursor:default}",
      "#" + POPUP_ID + " .dru-muted{border:1px solid #aaa;border-radius:7px;background:transparent;color:inherit;padding:6px 12px}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function isEditor(element) {
    return element instanceof HTMLElement && element.isContentEditable;
  }

  function textNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    let offset = 0;
    while ((node = walker.nextNode())) {
      const length = node.nodeValue.length;
      nodes.push({ node, start: offset, end: offset + length });
      offset += length;
    }
    return nodes;
  }

  function pointAt(nodes, offset, preferEnd = false) {
    for (const item of nodes) {
      if (offset < item.end || (preferEnd && offset === item.end)) {
        return { node: item.node, offset: Math.max(0, Math.min(item.node.nodeValue.length, offset - item.start)) };
      }
    }
    const last = nodes[nodes.length - 1];
    return last ? { node: last.node, offset: last.node.nodeValue.length } : null;
  }

  function rangeFor(nodes, start, end) {
    const first = pointAt(nodes, start);
    const last = pointAt(nodes, end, true);
    if (!first || !last) return null;
    const range = document.createRange();
    try {
      range.setStart(first.node, first.offset);
      range.setEnd(last.node, last.offset);
      return range;
    } catch {
      return null;
    }
  }

  function clearHighlights() {
    if (!globalThis.CSS?.highlights) return;
    for (const name of Object.values(HIGHLIGHT_NAMES)) CSS.highlights.delete(name);
  }

  function clearPopup() {
    if (popup) popup.remove();
    popup = null;
  }

  function diagnosticKey(item) {
    return [item.ruleId, item.start, item.end, item.text, (item.replacements || []).join("\u0001")].join("|");
  }

  function updateIgnoredRanges(previousText, currentText) {
    let prefix = 0;
    while (prefix < previousText.length && prefix < currentText.length &&
           previousText[prefix] === currentText[prefix]) prefix++;

    let suffix = 0;
    while (suffix < previousText.length - prefix &&
           suffix < currentText.length - prefix &&
           previousText[previousText.length - 1 - suffix] ===
             currentText[currentText.length - 1 - suffix]) suffix++;

    const oldChangeEnd = previousText.length - suffix;
    const newChangeEnd = currentText.length - suffix;
    const delta = newChangeEnd - oldChangeEnd;

    ignored = ignored.flatMap((item) => {
      if (item.end <= prefix) return [item];
      if (item.start >= oldChangeEnd) {
        return [{ ...item, start: item.start + delta, end: item.end + delta }];
      }
      return [];
    });
  }

  function isIgnored(item) {
    const key = diagnosticKey(item);
    return ignored.some((entry) => diagnosticKey(entry) === key);
  }

  function paint() {
    clearHighlights();
    activeRanges = [];
    if (!activeEditor || !activeEditor.isConnected || !globalThis.Highlight || !CSS.highlights) return;
    const nodes = textNodes(activeEditor);
    const groups = { error: [], warning: [], suggestion: [] };
    const totalLength = nodes.length ? nodes[nodes.length - 1].end : 0;

    for (const item of activeDiagnostics) {
      if (!Number.isInteger(item.start) || !Number.isInteger(item.end) ||
          item.start < 0 || item.end <= item.start || item.end > totalLength ||
          isIgnored(item)) continue;
      const range = rangeFor(nodes, item.start, item.end);
      if (!range) continue;
      const severity = HIGHLIGHT_NAMES[item.severity] ? item.severity : "suggestion";
      groups[severity].push(range);
      activeRanges.push({ diagnostic: item, range });
    }

    for (const [severity, ranges] of Object.entries(groups)) {
      if (ranges.length) CSS.highlights.set(HIGHLIGHT_NAMES[severity], new Highlight(...ranges));
    }
  }

  function makeButton(label, className, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }

  function openPopup(item, x, y) {
    clearPopup();
    ensureStyle();
    const box = document.createElement("section");
    box.id = POPUP_ID;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "توضیح و پیشنهاد دستورخط");

    const title = document.createElement("p");
    title.className = "dru-title";
    title.textContent = item.severity === "error" ? "نیازمند اصلاح" :
      item.severity === "warning" ? "نیازمند توجه" : "پیشنهاد نگارشی";
    box.appendChild(title);

    const message = document.createElement("p");
    message.className = "dru-message";
    message.textContent = item.message || "برای این عبارت پیشنهادی ثبت شده است.";
    box.appendChild(message);

    const proposed = (item.replacements || [])[0] || "";
    const suggestion = document.createElement("p");
    suggestion.className = "dru-message";
    if (proposed) {
      suggestion.appendChild(document.createTextNode("صورت پیشنهادی: "));
      const proposedText = document.createElement("span");
      proposedText.className = "dru-proposed-text";
      proposedText.textContent = proposed;
      suggestion.appendChild(proposedText);
    } else {
      suggestion.textContent = "برای این مورد صورت جایگزین مشخصی ثبت نشده است.";
    }
    box.appendChild(suggestion);

    const actions = document.createElement("div");
    actions.className = "dru-actions";
    actions.appendChild(makeButton("تصحیح کن", "dru-primary", () => {
      if (proposed) applyReplacement(item, proposed);
    }));
    actions.appendChild(makeButton("نادیده بگیر", "dru-muted", () => {
      if (!isIgnored(item)) ignored.push({ ...item, replacements: [...(item.replacements || [])] });
      clearPopup();
      paint();
    }));
    box.appendChild(actions);
    if (!proposed) actions.firstChild.disabled = true;

    document.body.appendChild(box);
    popup = box;
    const margin = 10;
    const rect = box.getBoundingClientRect();
    box.style.left = Math.max(margin, Math.min(x, innerWidth - rect.width - margin)) + "px";
    box.style.top = Math.max(margin, Math.min(y + 12, innerHeight - rect.height - margin)) + "px";
  }

  function applyReplacement(item, replacement) {
    if (!activeEditor || !activeEditor.isConnected) return;
    const currentText = activeEditor.textContent || "";
    if (currentText.slice(item.start, item.end) !== item.text) {
      clearPopup();
      return;
    }
    const nodes = textNodes(activeEditor);
    const startPoint = pointAt(nodes, item.start);
    const endPoint = pointAt(nodes, item.end, true);
    // Do not replace across formatting boundaries: deleting a multi-node
    // Range could otherwise remove inline markup from rich-text editors.
    if (!startPoint || !endPoint || startPoint.node !== endPoint.node) return;
    const range = document.createRange();
    range.setStart(startPoint.node, startPoint.offset);
    range.setEnd(endPoint.node, endPoint.offset);
    range.deleteContents();
    const inserted = document.createTextNode(replacement);
    range.insertNode(inserted);
    range.setStartAfter(inserted);
    range.collapse(true);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    activeEditor.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertReplacementText",
      data: replacement
    }));
    clearPopup();
    activeDiagnostics = activeDiagnostics.filter((entry) => entry !== item);
    paint();
  }

  function offsetAtPoint(editor, x, y) {
    let caret = null;
    if (document.caretPositionFromPoint) {
      const position = document.caretPositionFromPoint(x, y);
      if (position) {
        caret = document.createRange();
        caret.setStart(position.offsetNode, position.offset);
        caret.collapse(true);
      }
    } else if (document.caretRangeFromPoint) {
      caret = document.caretRangeFromPoint(x, y);
    }
    if (!caret || !editor.contains(caret.startContainer)) return null;
    const before = document.createRange();
    before.selectNodeContents(editor);
    try {
      before.setEnd(caret.startContainer, caret.startOffset);
      return before.toString().length;
    } catch {
      return null;
    }
  }

  function onClick(event) {
    if (!activeEditor || !activeEditor.isConnected || !activeEditor.contains(event.target)) return;
    const offset = offsetAtPoint(activeEditor, event.clientX, event.clientY);
    if (offset === null) return;
    const match = activeRanges.find(({ diagnostic }) =>
      offset >= diagnostic.start && offset <= diagnostic.end
    );
    if (match) openPopup(match.diagnostic, event.clientX, event.clientY);
  }

  function onKeydown(event) {
    if (event.key === "Escape") clearPopup();
  }

  function show(editor, diagnostics) {
    if (!isEditor(editor) || !Array.isArray(diagnostics)) return false;
    if (!globalThis.CSS?.highlights || !globalThis.Highlight) return false;
    ensureStyle();
    const currentText = editor.textContent || "";
    if (activeEditor !== editor) {
      ignored = [];
    } else if (currentText !== lastEditorText && lastEditorText !== null) {
      updateIgnoredRanges(lastEditorText, currentText);
    }
    activeEditor = editor;
    lastEditorText = currentText;
    activeDiagnostics = diagnostics.filter((item) =>
      item && Number.isInteger(item.start) && Number.isInteger(item.end) &&
      typeof item.text === "string" && Array.isArray(item.replacements)
    );
    paint();
    return true;
  }

  function clear() {
    clearPopup();
    clearHighlights();
    activeEditor = null;
    activeDiagnostics = [];
    activeRanges = [];
    ignored = [];
    lastEditorText = null;
  }

  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeydown, true);

  globalThis[GLOBAL_KEY] = Object.freeze({ show, clear, version: 1 });
})();