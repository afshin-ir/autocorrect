const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");
function extractBetween(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "missing handler: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing handler boundary: " + endMarker);
  return source.slice(start, end);
}

const productionHandlers = [
  extractBetween("  function isDelimiter(event) {", "\\n\\n  const pauseStorageKey"),
  extractBetween("  function onKeydown(event) {", "\\n\\n  function replaceInInput"),
  extractBetween("  function replaceInInput(input) {", "\\n\\n  function replaceInEditable"),
  extractBetween("  function replaceInEditable(target) {", "\\n\\n  function pointAtTextOffset"),
  extractBetween("  function pointAtTextOffset(root, offset) {", "\\n  document.addEventListener")
].join("\\n\\n");

class FakeHTMLElement {
  constructor() {
    this.isContentEditable = false;
    this.isConnected = true;
    this.disabled = false;
    this.readOnly = false;
    this.events = [];
  }
  dispatchEvent(event) {
    this.events.push(event);
    return true;
  }
}

class FakeInputEvent {
  constructor(type, init = {}) {
    this.type = type;
    Object.assign(this, init);
  }
}

class FakeInput extends FakeHTMLElement {
  constructor(value, type = "text", caret = value.length) {
    super();
    this.value = value;
    this.type = type;
    this.selectionStart = caret;
    this.selectionEnd = caret;
  }
  setRangeText(replacement, start, end, selectionMode) {
    this.value = this.value.slice(0, start) + replacement + this.value.slice(end);
    const caret = start + replacement.length;
    if (selectionMode === "end") {
      this.selectionStart = caret;
      this.selectionEnd = caret;
    }
  }
}

class FakeTextArea extends FakeInput {}

class FakeTextNode {
  constructor(value) {
    this.nodeValue = value;
  }
}

class FakeRange {
  constructor() {
    this.startContainer = null;
    this.startOffset = 0;
    this.endContainer = null;
    this.endOffset = 0;
    this.isCollapsed = false;
  }
  selectNodeContents(root) {
    this.root = root;
    this.startContainer = root.textNode;
    this.startOffset = 0;
    this.endContainer = root.textNode;
    this.endOffset = root.textNode.nodeValue.length;
  }
  setEnd(node, offset) {
    this.endContainer = node;
    this.endOffset = offset;
  }
  setStart(node, offset) {
    this.startContainer = node;
    this.startOffset = offset;
  }
  toString() {
    if (this.startContainer === this.endContainer) {
      return this.startContainer.nodeValue.slice(this.startOffset, this.endOffset);
    }
    return "";
  }
  deleteContents() {
    if (this.startContainer !== this.endContainer) throw new Error("multi-node range not supported by this focused fixture");
    const node = this.startContainer;
    node.nodeValue = node.nodeValue.slice(0, this.startOffset) + node.nodeValue.slice(this.endOffset);
    this.endOffset = this.startOffset;
  }
  insertNode(node) {
    const target = this.startContainer;
    target.nodeValue = target.nodeValue.slice(0, this.startOffset) +
      node.nodeValue + target.nodeValue.slice(this.startOffset);
    this.insertedLength = node.nodeValue.length;
  }
  setStartAfter() {
    this.startOffset += this.insertedLength || 0;
  }
  collapse(toStart) {
    this.isCollapsed = true;
    if (toStart) this.endOffset = this.startOffset;
    else this.endOffset = this.startOffset;
  }
}

class FakeEditor extends FakeHTMLElement {
  constructor(value) {
    super();
    this.isContentEditable = true;
    this.textNode = new FakeTextNode(value);
  }
  contains(node) {
    return node === this.textNode;
  }
  closest() {
    return this;
  }
  dispatchEvent(event) {
    this.events.push(event);
    return true;
  }
}

function createHarness(options = {}) {
  const selection = options.selection || { isCollapsed: true, anchorNode: null, anchorOffset: 0 };
  const document = {
    getSelection: () => selection,
    createRange: () => new FakeRange(),
    createTreeWalker: (root) => {
      let visited = false;
      return {
        nextNode() {
          if (visited) return null;
          visited = true;
          return root.textNode || null;
        }
      };
    }
  };
  const findCorrection = (text) => {
    const trigger = options.trigger || "اشتباه";
    if (!text.endsWith(trigger)) return null;
    return {
      start: text.length - trigger.length,
      end: text.length,
      replace: options.replacement || "درست"
    };
  };
  const generated = `let autocorrectPaused = initialPaused;\nlet rulesReady = initialRulesReady;\nlet halfSpaceSettingsReady = initialSettingsReady;\n${productionHandlers}\nreturn { onKeydown, replaceInInput, replaceInEditable, pointAtTextOffset };`const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = readFileSync(join(__dirname, "..", "content.js"), "utf8");
function extractBetween(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, "missing handler: " + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, "missing handler boundary: " + endMarker);
  return source.slice(start, end);
}

const productionHandlers = [
  extractBetween("  function isDelimiter(event) {", "\\n\\n  const pauseStorageKey"),
  extractBetween("  function onKeydown(event) {", "\\n\\n  function replaceInInput"),
  extractBetween("  function replaceInInput(input) {", "\\n\\n  function replaceInEditable"),
  extractBetween("  function replaceInEditable(target) {", "\\n\\n  function pointAtTextOffset"),
  extractBetween("  function pointAtTextOffset(root, offset) {", "\\n  document.addEventListener")
].join("\\n\\n");

class FakeHTMLElement {
  constructor() {
    this.isContentEditable = false;
    this.isConnected = true;
    this.disabled = false;
    this.readOnly = false;
    this.events = [];
  }
  dispatchEvent(event) {
    this.events.push(event);
    return true;
  }
}

class FakeInputEvent {
  constructor(type, init = {}) {
    this.type = type;
    Object.assign(this, init);
  }
}

class FakeInput extends FakeHTMLElement {
  constructor(value, type = "text", caret = value.length) {
    super();
    this.value = value;
    this.type = type;
    this.selectionStart = caret;
    this.selectionEnd = caret;
  }
  setRangeText(replacement, start, end, selectionMode) {
    this.value = this.value.slice(0, start) + replacement + this.value.slice(end);
    const caret = start + replacement.length;
    if (selectionMode === "end") {
      this.selectionStart = caret;
      this.selectionEnd = caret;
    }
  }
}

class FakeTextArea extends FakeInput {}

class FakeTextNode {
  constructor(value) {
    this.nodeValue = value;
  }
}

class FakeRange {
  constructor() {
    this.startContainer = null;
    this.startOffset = 0;
    this.endContainer = null;
    this.endOffset = 0;
    this.isCollapsed = false;
  }
  selectNodeContents(root) {
    this.root = root;
    this.startContainer = root.textNode;
    this.startOffset = 0;
    this.endContainer = root.textNode;
    this.endOffset = root.textNode.nodeValue.length;
  }
  setEnd(node, offset) {
    this.endContainer = node;
    this.endOffset = offset;
  }
  setStart(node, offset) {
    this.startContainer = node;
    this.startOffset = offset;
  }
  toString() {
    if (this.startContainer === this.endContainer) {
      return this.startContainer.nodeValue.slice(this.startOffset, this.endOffset);
    }
    return "";
  }
  deleteContents() {
    if (this.startContainer !== this.endContainer) throw new Error("multi-node range not supported by this focused fixture");
    const node = this.startContainer;
    node.nodeValue = node.nodeValue.slice(0, this.startOffset) + node.nodeValue.slice(this.endOffset);
    this.endOffset = this.startOffset;
  }
  insertNode(node) {
    const target = this.startContainer;
    target.nodeValue = target.nodeValue.slice(0, this.startOffset) +
      node.nodeValue + target.nodeValue.slice(this.startOffset);
    this.insertedLength = node.nodeValue.length;
  }
  setStartAfter() {
    this.startOffset += this.insertedLength || 0;
  }
  collapse(toStart) {
    this.isCollapsed = true;
    if (toStart) this.endOffset = this.startOffset;
    else this.endOffset = this.startOffset;
  }
}

class FakeEditor extends FakeHTMLElement {
  constructor(value) {
    super();
    this.isContentEditable = true;
    this.textNode = new FakeTextNode(value);
  }
  contains(node) {
    return node === this.textNode;
  }
  closest() {
    return this;
  }
  dispatchEvent(event) {
    this.events.push(event);
    return true;
  }
}

function createHarness(options = {}) {
  const selection = options.selection || { isCollapsed: true, anchorNode: null, anchorOffset: 0 };
  const document = {
    getSelection: () => selection,
    createRange: () => new FakeRange(),
    createTreeWalker: (root) => {
      let visited = false;
      return {
        nextNode() {
          if (visited) return null;
          visited = true;
          return root.textNode || null;
        }
      };
    }
  };
  const findCorrection = (text) => {
    const trigger = options.trigger || "اشتباه";
    if (!text.endsWith(trigger)) return null;
    return {
      start: text.length - trigger.length,
      end: text.length,
      replace: options.replacement || "درست"
    };
  };
  const generated = `let autocorrectPaused = initialPaused;
let rulesReady = initialRulesReady;
let halfSpaceSettingsReady = initialSettingsReady;
${productionHandlers}
return { onKeydown, replaceInInput, replaceInEditable, pointAtTextOffset };`
  const handlers = new Function(
    "findCorrection", "initialPaused", "initialRulesReady", "initialSettingsReady",
    "HTMLElement", "HTMLTextAreaElement", "HTMLInputElement", "InputEvent", "document", generated
  )(
    findCorrection,
    options.paused === true,
    options.rulesReady !== false,
    options.settingsReady !== false,
    FakeHTMLElement,
    FakeTextArea,
    FakeInput,
    FakeInputEvent,
    document
  );
  return { ...handlers, selection, document };
}

function keydown(target, overrides = {}) {
  return {
    key: " ",
    target,
    isComposing: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...overrides
  };
}

test("corrects an input at the caret and preserves text after it", () => {
  const input = new FakeInput("اشتباه ادامه", "text", "اشتباه".length);
  createHarness().onKeydown(keydown(input));
  assert.equal(input.value, "درست ادامه");
  assert.equal(input.selectionStart, "درست".length);
  assert.equal(input.events.length, 1);
  assert.equal(input.events[0].inputType, "insertReplacementText");
  assert.equal(input.events[0].data, "درست");
});

test("corrects textarea content through the same keyboard path", () => {
  const area = new FakeTextArea("اشتباه");
  createHarness().onKeydown(keydown(area));
  assert.equal(area.value, "درست");
  assert.equal(area.events.length, 1);
});

test("does not replace a selected range", () => {
  const input = new FakeInput("اشتباه", "text", 0);
  input.selectionEnd = input.value.length;
  createHarness().onKeydown(keydown(input));
  assert.equal(input.value, "اشتباه");
  assert.equal(input.events.length, 0);
});

test("does not correct during IME composition or with modifier keys", () => {
  for (const event of [
    keydown(new FakeInput("اشتباه"), { isComposing: true }),
    keydown(new FakeInput("اشتباه"), { ctrlKey: true }),
    keydown(new FakeInput("اشتباه"), { metaKey: true }),
    keydown(new FakeInput("اشتباه"), { altKey: true })
  ]) {
    const target = event.target;
    createHarness().onKeydown(event);
    assert.equal(target.value, "اشتباه");
    assert.equal(target.events.length, 0);
  }
});

test("ignores unsupported input types and non-delimiter keys", () => {
  const password = new FakeInput("اشتباه", "password");
  const ordinaryKey = new FakeInput("اشتباه");
  createHarness().onKeydown(keydown(password));
  createHarness().onKeydown(keydown(ordinaryKey, { key: "x" }));
  assert.equal(password.value, "اشتباه");
  assert.equal(ordinaryKey.value, "اشتباه");
});

test("waits until rules and settings have loaded", () => {
  for (const options of [{ rulesReady: false }, { settingsReady: false }, { paused: true }]) {
    const input = new FakeInput("اشتباه");
    createHarness(options).onKeydown(keydown(input));
    assert.equal(input.value, "اشتباه");
    assert.equal(input.events.length, 0);
  }
});

test("corrects a contenteditable text node and restores the caret", () => {
  const editor = new FakeEditor("اشتباه ادامه");
  const selection = { isCollapsed: true, anchorNode: editor.textNode, anchorOffset: "اشتباه".length };
  const harness = createHarness({ selection });
  harness.onKeydown(keydown(editor));
  assert.equal(editor.textNode.nodeValue, "درست ادامه");
  assert.equal(selection.anchorNode, editor.textNode);
  assert.equal(selection.anchorOffset, "درست".length);
  assert.equal(editor.events.length, 1);
  assert.equal(editor.events[0].inputType, "insertReplacementText");
});

test("does not alter contenteditable when the selection is not collapsed", () => {
  const editor = new FakeEditor("اشتباه");
  const selection = { isCollapsed: false, anchorNode: editor.textNode, anchorOffset: 6 };
  createHarness({ selection }).onKeydown(keydown(editor));
  assert.equal(editor.textNode.nodeValue, "اشتباه");
  assert.equal(editor.events.length, 0);
});

test("does not alter contenteditable when the caret is outside the editor", () => {
  const editor = new FakeEditor("اشتباه");
  const outside = new FakeTextNode("اشتباه");
  const selection = { isCollapsed: true, anchorNode: outside, anchorOffset: 6 };
  createHarness({ selection }).onKeydown(keydown(editor));
  assert.equal(editor.textNode.nodeValue, "اشتباه");
  assert.equal(editor.events.length, 0);
});
