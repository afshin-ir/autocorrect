const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { firefox, chromium, webkit } = require("playwright");

const browserType = ({ firefox, chromium, webkit })[process.env.BROWSER || "firefox"];
if (!browserType) throw new Error(`Unsupported BROWSER: ${process.env.BROWSER}`);

const extensionScript = readFileSync(join(__dirname, "..", "content.js"), "utf8");

async function createEditor(kind) {
  const browser = await browserType.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(`
    <textarea id="textarea"></textarea>
    <input id="input" type="text">
    <div id="editable" contenteditable="true"><p></p></div>
  `);
  await page.evaluate(() => {
    window.browser = {
      runtime: {
        sendMessage: async (message) => message?.type === "autocorrect:get-rules" ? [] : {},
        onMessage: { addListener() {} }
      },
      storage: {
        local: { get: async () => ({}) },
        onChanged: { addListener() {} }
      }
    };
  });
  await page.addScriptTag({ content: extensionScript });
  const selector = kind === "contenteditable" ? "#editable" : `#${kind}`;
  return { browser, page, editor: page.locator(selector), kind };
}

async function typeText(editor, text) {
  await editor.click();
  await editor.pressSequentially(text);
}

async function readText(editor, kind) {
  return kind === "contenteditable" ? editor.textContent() : editor.inputValue();
}

async function caretOffset(page, kind) {
  return page.evaluate((selector) => {
    const element = document.querySelector(selector);
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      return element.selectionStart;
    }
    const selection = document.getSelection();
    if (!selection?.anchorNode || !element.contains(selection.anchorNode)) return null;
    const range = document.createRange();
    range.selectNodeContents(element);
    range.setEnd(selection.anchorNode, selection.anchorOffset);
    return range.toString().length;
  }, kind === "contenteditable" ? "#editable" : `#${kind}`);
}

for (const kind of ["input", "textarea", "contenteditable"]) {
  test(`${kind}: Space correction is one undoable operation and keeps the space`, async () => {
    const { browser, page, editor } = await createEditor(kind);
    try {
      await typeText(editor, "خانه ای");
      await editor.press("Space");
      await page.waitForFunction(({ selector }) => {
        const value = document.querySelector(selector).value ?? document.querySelector(selector).textContent;
        return value.startsWith("خانه‌ای") && /[ \\u00a0]$/u.test(value);
      }, { selector: kind === "contenteditable" ? "#editable" : `#${kind}` }, { timeout: 5000 });
      const corrected = await readText(editor, kind);
      const trailingSpace = corrected.slice("خانه‌ای".length);
      assert.ok(trailingSpace === " " || trailingSpace === "\\u00a0");
      assert.equal(corrected, "خانه‌ای" + trailingSpace);
      const original = "خانه ای" + trailingSpace;

      await editor.press("Control+z");
      assert.equal(await readText(editor, kind), original);
      assert.equal(await caretOffset(page, kind), original.length);

      await editor.press("Control+Shift+z");
      assert.equal(await readText(editor, kind), corrected);
      assert.equal(await caretOffset(page, kind), corrected.length);
    } finally {
      await browser.close();
    }
  });

  test(`${kind}: punctuation correction is one undoable operation and keeps punctuation`, async () => {
    const { browser, page, editor } = await createEditor(kind);
    try {
      await typeText(editor, "خانه ای");
      await editor.press(".");
      await page.waitForFunction(({ selector }) =>
        (document.querySelector(selector).value ?? document.querySelector(selector).textContent) === "خانه‌ای.",
        { selector: kind === "contenteditable" ? "#editable" : `#${kind}` },
        { timeout: 5000 }
      );
      assert.equal(await readText(editor, kind), "خانه‌ای.");

      await editor.press("Control+z");
      assert.equal(await readText(editor, kind), "خانه ای.");
      assert.equal(await caretOffset(page, kind), "خانه ای.".length);

      await editor.press("Control+Shift+z");
      assert.equal(await readText(editor, kind), "خانه‌ای.");
      assert.equal(await caretOffset(page, kind), "خانه‌ای.".length);
    } finally {
      await browser.close();
    }
  });
}
