"use strict";

const SOURCE = Object.freeze({
  title: "دستور خط فارسی (ویرایش جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۲، جدول صامت میانجی پیش از شناسه‌های فعلی",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});

const PATTERN = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+ه) +(ایم|ام|اید|اند)(?=$|[^\p{L}\p{M}\p{N}_])/gu;

const verbalSuffixRule = Object.freeze({
  id: "fa.halfspace.verbal-suffix",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText) {
    const diagnostics = [];
    PATTERN.lastIndex = 0;

    for (const match of inputText.matchAll(PATTERN)) {
      const start = match.index + match[1].length;
      const end = match.index + match[0].length;
      const original = inputText.slice(start, end);
      const replacement = match[2] + "\u200c" + match[3];
      if (original === replacement) continue;

      diagnostics.push({
        start,
        end,
        text: original,
        message: "شناسهٔ فعلی پس از واژهٔ مختوم به «ه» با نیم‌فاصله نوشته می‌شود.",
        replacements: [replacement],
        autoFix: { replacement, policy: "safe-only" },
        source: SOURCE
      });
    }

    return diagnostics;
  }
});

module.exports = {
  verbalSuffixRule
};
