"use strict";

const SOURCE = Object.freeze({
  title: "دستور خطّ فارسی (ویراست دوم)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۴۰، بخش پیشوندهای «می» و «همی»"
});

const MI_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])(نمی|می|همی(?= +گوید)) +([\p{L}\p{M}\u200c]+)(?=$|[^\p{L}\p{M}\p{N}_])/gu;

const miHalfSpaceRule = Object.freeze({
  id: "fa.halfspace.mi",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze(inputText) {
    const diagnostics = [];
    MI_PATTERN.lastIndex = 0;

    for (const match of inputText.matchAll(MI_PATTERN)) {
      const boundaryLength = match[1].length;
      const prefix = match[2];
      const word = match[3];
      const start = match.index + boundaryLength;
      const end = match.index + match[0].length;
      const beforeStart = inputText.slice(0, start);
      if (/(^|[^\p{L}\p{M}\p{N}_])(?:در|فرا|ور) $/u.test(beforeStart)) continue;
      const original = inputText.slice(start, end);
      const replacement = prefix + "\u200c" + word;

      if (original === replacement) continue;

      diagnostics.push({
        start,
        end,
        text: original,
        message: "پیشوند «می/نمی» باید با نیم‌فاصله به فعل متصل شود.",
        replacements: [replacement],
        source: SOURCE,
        autoFix: {
          replacement,
          policy: "safe-only"
        }
      });
    }

    return diagnostics;
  }
});

module.exports = {
  miHalfSpaceRule
};
