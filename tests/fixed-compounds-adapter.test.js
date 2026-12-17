"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { createRuleRegistry } = require("../core/rule-registry.js");
const { analyzeText } = require("../core/engine.js");
const { applyFixes } = require("../core/diagnostics.js");
const { fixedCompoundsRule, CORRECTIONS } = require("../core/rules/fixed-compounds.js");
const { analyzeExperimentalText, analyzeExperimentalRule, experimentalRules } = require("../core/experimental-engine.js");

function run(text, mode = "review", enabled = true) {
  return analyzeText(text, {
    registry: createRuleRegistry([fixedCompoundsRule]),
    mode,
    settings: { [fixedCompoundsRule.id]: enabled }
  });
}
function byRule(result) {
  return result.diagnostics.filter((item) => item.ruleId === fixedCompoundsRule.id);
}

test("preserves the Academy's Arabic-derived spelling examples on printed pages 56–57", () => {
  const input = [
    "برائت", "جهت", "رحمت", "قضات", "مراقبت", "نظارت",
    "آتیه", "علاقه", "مراقبه", "معاینه", "نظاره",
    "علاقه‌مند", "مراقبه‌ای", "معاینۀ بیمار", "نظارگان",
    "ثقة‌الاسلام", "خاتمة‌الامر", "دایرة‌المعارف", "کاملةالوداد", "لیلة‌القدر",
    "آیت‌اللّٰه", "حجّت‌الاسلام",
    "زکات", "صلات", "مشکات", "حیاتی", "زکاتی", "صلاتی", "مشکاتی",
    "المثنّیٰ", "الٰه", "الیٰ", "اولیٰ", "حتّیٰ", "علیٰ",
    "صغریٰ", "طوبیٰ", "عیسیٰ", "کبریٰ", "مجتبیٰ", "مرتضیٰ", "مصطفیٰ", "موسیٰ", "هدیٰ",
    "اسماعیل", "رحمان", "هارون", "اعلیحضرت", "الهی",
    "اَعلام‌الهدیٰ", "بَدرالدُّجیٰ", "طوبیٰ‌لک", "لاتُعَدُّولاتُحصیٰ",
    "سِدرة‌المنتهیٰ", "لاتُحصیٰ", "آل‌طاها", "یاسین"
  ].join("؛ ");
  const result = run(input);
  assert.equal(byRule(result).length, 0);
  assert.equal(result.fixes.length, 0);
});

test("attributes every fixed-compound correction to the second edition without a legacy URL", () => {
  assert.equal(fixedCompoundsRule.source.title, "دستور خطّ فارسی (ویراست دوم)");
  for (const item of CORRECTIONS) {
    assert.equal(item.source.title, "دستور خطّ فارسی (ویراست دوم)", item.trigger);
    assert.equal(item.source.url, undefined, item.trigger);
  }
});

test("uses the same fixed-compound rule for typing and review corrections", () => {
  for (const item of CORRECTIONS.filter((entry) => entry.autoFix !== false)) {
    const result = analyzeExperimentalRule(item.trigger, fixedCompoundsRule.id, { mode: "typing" });
    const matchingFixes = result.fixes.filter((fix) => fix.start === 0 && fix.end === item.trigger.length);
    assert.equal(matchingFixes.length, 1, item.trigger);
    assert.equal(matchingFixes[0].replacement, item.replacement, item.trigger);
  }
  for (const item of CORRECTIONS.filter((entry) => entry.autoFix === false)) {
    const result = analyzeExperimentalRule(item.trigger, fixedCompoundsRule.id, { mode: "typing" });
    assert.equal(result.fixes.length, 0, item.trigger);
  }
});

test("corrects explicit spacing examples from printed pages 35–36", () => {
  const input = "این طور، هر کدام، هیچ کس، چنان که";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(applyFixes(input, result.fixes), "این‌طور، هرکدام، هیچ‌کس، چنان‌که");
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۳۵")));
});

test("follows lexicalized exceptions and connected forms on printed pages 35–37", () => {
  const input = "این‌که، آن‌که، هر آینه، هر چند، هر طور، هر‌چند، همین‌خانه، هیچ‌کس، این‌خانه";
  const result = run(input);
  assert.equal(byRule(result).length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "این‌که، آن‌که، هرآینه، هرچند، هرطور، هرچند، همین خانه، هیچ‌کس، این خانه"
  );
});

test("does not flag the book's canonical lexicalized forms", () => {
  const input = "اینجا، آنجا، اینکه، آنکه، این‌که، آن‌که، هرآینه، هرازگاهی، هرچند، هرطور، هرکدام، هریک، هیچ‌کدام، هیچ‌کس، هیچ‌گاه، هیچ‌گونه، هیچ‌یک، همین‌که، همینکه";
  assert.equal(byRule(run(input)).length, 0);
});

test("does not guess between the two printed spellings of همین‌که/همینکه", () => {
  assert.equal(byRule(run("همین که")).length, 0);
});

test("does not guess between the three documented readings of این/آن + که", () => {
  const input = "این که حرف تازه‌ای نیست؛ آن که آمد؛ این‌که را می‌دانم؛ آن‌که را می‌خواهم";
  assert.equal(byRule(run(input)).length, 0);
});

test("applies the exact demonstrative compounds and preserves their canonical exceptions", () => {
  const input = "اینطور؛ آنطور؛ اینگونه؛ آنگونه؛ این طور؛ آن گونه؛ این جا؛ آن جا؛ آن چه؛ این‌خانه";
  const result = run(input);
  assert.equal(byRule(result).length, 10);
  assert.equal(
    applyFixes(input, result.fixes),
    "این‌طور؛ آن‌طور؛ این‌گونه؛ آن‌گونه؛ این‌طور؛ آن‌گونه؛ اینجا؛ آنجا؛ آنچه؛ این خانه"
  );
  const canonical = "این‌طور؛ آن‌طور؛ این‌گونه؛ آن‌گونه؛ اینجا؛ آنجا؛ اینکه؛ آنکه؛ آنچه؛ این‌که؛ آن‌که";
  assert.equal(byRule(run(canonical)).length, 0);
});

test("keeps vocative «ای» separate and does not alter already correct forms", () => {
  const input = "ایخدا؛ ایکه؛ ای‌خدا؛ ای‌که؛ ای خدا؛ ای که";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(applyFixes(input, result.fixes), "ای خدا؛ ای که؛ ای خدا؛ ای که؛ ای خدا؛ ای که");
  assert.equal(byRule(run("ای خدا؛ ای که")).length, 0);
});

test("applies the «که» compounds while preserving the listed lexical exceptions", () => {
  const input = "چون که؛ چونکه؛ چنان که؛ چنانکه؛ بلکه؛ اینکه؛ آنکه؛ این‌که؛ آن‌که؛ شما که";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(
    applyFixes(input, result.fixes),
    "چون‌که؛ چون‌که؛ چنان‌که؛ چنان‌که؛ بلکه؛ اینکه؛ آنکه؛ این‌که؛ آن‌که؛ شما که"
  );
  assert.equal(byRule(run("چون‌که؛ چنان‌که؛ بلکه؛ اینکه؛ آنکه؛ شما که")).length, 0);
});

test("does not infer spacing for «را» from suffix shape or ignore its lexical exceptions", () => {
  const input = "کتاب را؛ من را؛ مرا؛ چرا آمدی؟؛ چرا که نه؛ این‌که را می‌دانم";
  const result = run(input);
  assert.equal(byRule(result).length, 0);
  assert.equal(applyFixes(input, result.fixes), input);
});

test("limits «چه» corrections to the explicit lexicalized examples", () => {
  const input = "چه طور؛ چه‌قدر؛ چه گونه؛ چه کسی؛ چه کتابی";
  const result = run(input);
  assert.equal(byRule(result).length, 3);
  assert.equal(applyFixes(input, result.fixes), "چطور؛ چقدر؛ چگونه؛ چه کسی؛ چه کتابی");
  assert.equal(byRule(run("چطور؛ چقدر؛ چگونه؛ چرا")).length, 0);
});

test("keeps the exact full-space and half-space exceptions on printed page 35", () => {
  const input = "هرازگاهی، هر از گاهی، هر‌ازگاهی، هریک، هر‌یک، هر یک، هیچکدام، هیچکس، هیچگاه، هیچگونه، هیچیک، هیچ‌کس، هیچ کدام";
  const result = run(input);
  assert.equal(byRule(result).length, 10);
  assert.equal(
    applyFixes(input, result.fixes),
    "هرازگاهی، هرازگاهی، هرازگاهی، هریک، هریک، هریک، هیچ‌کدام، هیچ‌کس، هیچ‌گاه، هیچ‌گونه، هیچ‌یک، هیچ‌کس، هیچ‌کدام"
  );
});

test("preserves all five lexicalized «هیچ» forms with ZWNJ and repairs spaced or joined variants", () => {
  const examples = [
    ["کدام", "هیچ‌کدام"],
    ["کس", "هیچ‌کس"],
    ["گاه", "هیچ‌گاه"],
    ["گونه", "هیچ‌گونه"],
    ["یک", "هیچ‌یک"]
  ];
  for (const [suffix, canonical] of examples) {
    for (const input of [`هیچ ${suffix}`, `هیچ${suffix}`]) {
      const result = run(input);
      assert.equal(byRule(result).length, 1, input);
      assert.equal(applyFixes(input, result.fixes), canonical, input);
    }
    assert.equal(byRule(run(canonical)).length, 0, canonical);
  }
});

test("applies general full-space rules while preserving listed ZWNJ exceptions", () => {
  const input = "این‌خانه، ای‌خدا، همین‌خانه، همان‌جور، هیچ‌خانه";
  const result = run(input);
  assert.equal(byRule(result).length, 4);
  assert.equal(applyFixes(input, result.fixes), "این خانه، ای خدا، همین خانه، همان‌جور، هیچ خانه");
});

test("corrects the exact prefix examples listed on printed pages 37–38", () => {
  const input = "ابر رسانا، با قاعده، پرا شنوی، بین‌رشته‌ای، پسا تحریم";
  const result = run(input);
  assert.equal(byRule(result).length, 5);
  assert.equal(
    applyFixes(input, result.fixes),
    "ابررسانا، باقاعده، پراشنوی، بینارشته‌ای، پساتحریم"
  );
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۳۷")));
});

test("covers the explicit prefixoids ending in kasra and silent heh on printed page 38", () => {
  const input = "سوء استفاده، ضد زنگ، غیر اصولی، پاره وقت، نصفه کاره، نیمه تعطیل";
  const result = run(input);
  assert.equal(byRule(result).length, 6);
  assert.equal(
    applyFixes(input, result.fixes),
    "سوءاستفاده، ضدزنگ، غیراصولی، پاره‌وقت، نصفه‌کاره، نیمه‌تعطیل"
  );
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۳۷–۳۸")));
});

test("keeps the listed پیش-/پس- lexicalized examples as context-sensitive suggestions", () => {
  const examples = [
    ["پیش اب", "پیشاب"], ["پیش آهنگ", "پیشاهنگ"], ["پیش تاز", "پیشتاز"],
    ["پیش خدمت", "پیشخدمت"], ["پیش داد", "پیشداد"], ["پیش دار", "پیشدار"],
    ["پیش داشت", "پیشداشت"], ["پیش کار", "پیشکار"], ["پیش کوه", "پیشکوه"],
    ["پیش گاه", "پیشگاه"], ["پیش گفتار", "پیشگفتار"], ["پیش گو", "پیشگو"],
    ["پیش گیری", "پیشگیری"], ["پیش نهاد", "پیشنهاد"], ["پیش وا", "پیشوا"],
    ["پیش وند", "پیشوند"], ["پس آب", "پساب"], ["پس وند", "پسوند"],
    ["پیش آمد", "پیشامد"], ["پیش آیند", "پیشایند"], ["پیش برد", "پیشبرد"],
    ["پیش رفت", "پیشرفت"], ["پیش رفته", "پیشرفته"], ["پیش رو", "پیشرو"],
    ["پیش روی", "پیشروی"], ["پس رفت", "پسرفت"], ["پس ماند", "پسماند"],
    ["پیش باز", "پیشباز"], ["پیش واز", "پیشواز"],
    ["آنتی بیوتیک", "آنتی‌بیوتیک"], ["پان هلنیسم", "پان‌هلنیسم"], ["تله کابین", "تله‌کابین"],
    ["مولتی میلیونر", "مولتی‌میلیونر"], ["مولتی ویتامین", "مولتی‌ویتامین"],
    ["میکرو فیلم", "میکروفیلم"], ["نقش گرا", "نقش‌گرا"], ["نقش گرایی", "نقش‌گرایی"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("automatically corrects mandatory forms for the explicit Arabic «ب» forms and به‌لیمو", () => {
  const examples = [
    ["بال عکس", "بالعکس"], ["برأی العین", "برأی‌العین"],
    ["به ذاته", "بذاته"], ["به شخصه", "بشخصه"], ["به علاوه", "بعلاوه"],
    ["به عینه", "بعینه"], ["به نفسه", "بنفسه"], ["ما بازاء", "مابازاء"],
    ["به لیمو", "به‌لیمو"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "error", input);
    assert.ok(byRule(result)[0].autoFix, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 1, input);
    assert.ok(byRule(result)[0].source.locator.includes("۳۹"), input);
  }
});

test("corrects the listed compounds with «به» on printed page 39", () => {
  const input = "به خصوص، به سختی، به محض، به موجب و به جهت";
  const result = run(input);
  assert.equal(byRule(result).length, 5);
  assert.equal(
    applyFixes(input, result.fixes),
    "به‌خصوص، به‌سختی، به‌محض، به‌موجب و به‌جهت"
  );
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۳۹")));
});

test("corrects only grounded compound and suffix examples from printed pages 61–62", () => {
  const input = "جشن واره، هم سان، توجیه گر، غلام باره، نوشته جات، فصل نامه، سفارت خانه و تک تک";
  const result = run(input);
  assert.equal(byRule(result).length, 8);
  assert.equal(
    applyFixes(input, result.fixes),
    "جشنواره، همسان، توجیه‌گر، غلام‌باره، نوشته‌جات، فصلنامه، سفارتخانه و تک‌تک"
  );
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۶۱")));
});

test("covers the explicit suffix and lexicalized examples on printed pages 61–62", () => {
  const examples = [
    ["جشن واره", "جشنواره"], ["سنگ واره", "سنگواره"], ["گاه واره", "گاهواره"], ["ماه واره", "ماهواره"],
    ["هم سان", "همسان"], ["یک سان", "یکسان"],
    ["توجیه گر", "توجیه‌گر"], ["افراط گری", "افراط‌گری"],
    ["برق آسا", "برق‌آسا"], ["غول آسا", "غول‌آسا"], ["خشم آگین", "خشم‌آگین"], ["شرم آگین", "شرم‌آگین"],
    ["شکم باره", "شکم‌باره"], ["غلام باره", "غلام‌باره"], ["لاابالی گری", "لاابالی‌گری"],
    ["بدلی جات", "بدلی‌جات"], ["ترشی جات", "ترشی‌جات"], ["نوشته جات", "نوشته‌جات"],
    ["سرخ فام", "سرخ‌فام"], ["آتش فام", "آتش‌فام"], ["تلخ وش", "تلخ‌وش"], ["لولی وش", "لولی‌وش"],
    ["سفارت خانه", "سفارتخانه"], ["غسال خانه", "غسالخانه"], ["کتاب خانه", "کتابخانه"],
    ["گل خانه", "گلخانه"], ["می خانه", "میخانه"], ["اساس نامه", "اساسنامه"], ["بخش نامه", "بخشنامه"],
    ["دانش نامه", "دانشنامه"], ["سال نامه", "سالنامه"], ["شاه نامه", "شاهنامه"], ["فصل نامه", "فصلنامه"],
    ["قطع نامه", "قطعنامه"], ["قول نامه", "قولنامه"], ["ماه نامه", "ماهنامه"],
    ["تک تک", "تک‌تک"], ["جفت جفت", "جفت‌جفت"], ["فرد فرد", "فردفرد"], ["بدو بدو", "بدوبدو"],
    ["دست به دست", "دست‌به‌دست"], ["رو به رو", "روبه‌رو"], ["دور ا دور", "دورادور"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(applyFixes(input, result.fixes), expected, input);
    assert.ok(byRule(result)[0].source.locator.includes("۶۱"), input);
  }
});

test("does not import unsupported or uncertain forms from secondary lists", () => {
  const input = "غلام بچه، فضا نامه، لالایی گری، گاواره، الله زار، ش پز";
  assert.equal(byRule(run(input)).length, 0);
});

test("covers explicit present-stem and repeated-compound examples on pages 61–66", () => {
  const examples = [
    ["اخم آلود", "اخم‌آلود"], ["خواب آلود", "خواب‌آلود"],
    ["ره آورد", "ره‌آورد"], ["گله آمیز", "گله‌آمیز"], ["مه آلود", "مه‌آلود"],
    ["پاگون دار", "پاگون‌دار"], ["خوش پز", "خوش‌پُز"], ["شیک پوش", "شیک‌پوش"],
    ["اندوه بار", "اندوه‌بار"], ["ریاضی دان", "ریاضی‌دان"], ["زبان شناس", "زبان‌شناس"],
    ["گیاه شناس", "گیاه‌شناس"], ["مشقت بار", "مشقت‌بار"], ["موسیقی دان", "موسیقی‌دان"],
    ["پایین پایین‌ها", "پایین‌پایین‌ها"], ["خط خطی", "خط‌خطی"], ["کم کم", "کم‌کم"],
    ["لنگ لنگان", "لنگ‌لنگان"], ["یکی یکی", "یکی‌یکی"],
    ["جا به جا", "جابه‌جا"], ["جابه جا", "جابه‌جا"], ["جور وا جور", "جورواجور"],
    ["دم به دم", "دم‌به‌دم"], ["سر به سر", "سربه‌سر"], ["سر تا سر", "سرتاسر"], ["سرا سر", "سراسر"],
    ["گوش تا گوش", "گوش‌تاگوش"], ["لحظه به لحظه", "لحظه‌به‌لحظه"], ["مو به مو", "موبه‌مو"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(applyFixes(input, result.fixes), expected, input);
  }
});

test("automatically corrects mandatory forms for the page-61 suffix examples", () => {
  const examples = [
    ["پانزده گانه", "پانزده‌گانه"], ["پنج گانه", "پنج‌گانه"],
    ["ده گانه", "ده‌گانه"], ["ده‌گان", "دهگان"], ["بیست‌گانی", "بیستگانی"], ["سی ام", "سی‌ام"],
    ["سی امی", "سی‌امی"], ["سی امین", "سی‌امین"],
    ["دروازه بان", "دروازه‌بان"], ["دیوانه وار", "دیوانه‌وار"],
    ["زباله دان", "زباله‌دان"], ["علاقه مند", "علاقه‌مند"],
    ["لاله زار", "لاله‌زار"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "error", input);
    assert.ok(byRule(result)[0].autoFix, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 1, input);
  }
});

test("automatically corrects mandatory forms for page-62 lexicalized exceptions", () => {
  const examples = [
    ["بزرگ‌وار", "بزرگوار"], ["سوگ‌وار", "سوگوار"],
    ["عیال‌وار", "عیالوار"], ["ماه‌وار", "ماهوار"],
    ["راه‌وار", "راهوار"], ["شاه‌وار", "شاهوار"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "error", input);
    assert.ok(byRule(result)[0].autoFix, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 1, input);
  }
});

test("keeps context-dependent page-62 lexicalized exceptions as suggestions", () => {
  const examples = [
    ["آب‌رو", "آبرو"], ["آب‌شار", "آبشار"], ["الف‌با", "الفبا"],
    ["تخت‌خواب", "تختخواب"], ["رخت‌خواب", "رختخواب"], ["گل‌آب", "گلاب"], ["گل‌برگ", "گلبرگ"],
    ["دست‌آس", "دستاس"], ["پس آب", "پساب"], ["خوش آب", "خوشاب"], ["زه آب", "زهاب"], ["مه آب", "مهاب"], ["شب نم", "شبنم"], ["کوه پایه", "کوهپایه"],
    ["اخم آلو", "اخمالو"], ["خواب آلو", "خوابالو"], ["نما وا", "نماوا"], ["نما هنگ", "نماهنگ"],
    ["بی فام", "بی‌فام"], ["تک فام", "تک‌فام"], ["فام تن", "فام‌تن"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("keeps page-63 lexicalized compounds as context-sensitive suggestions", () => {
  const examples = [
    ["بس آمد", "بسامد"], ["پی آمد", "پیامد"], ["تک آور", "تکاور"],
    ["خوش آمد", "خوشامد"], ["خوش آیند", "خوشایند"],
    ["دست آورد", "دستاورد"], ["دست آویز", "دستاویز"],
    ["رزم آیش", "رزمایش"], ["گرد همایی", "گردهمایی"],
    ["گرم آبه", "گرمابه"], ["نو شابه", "نوشابه"],
    ["هم آورد", "هماورد"], ["هم آویز", "هماویز"],
    ["هم آهنگ", "هماهنگ"], ["هم آیش", "همایش"],
    ["جنگ آور", "جنگاور"], ["دل آور", "دلاور"], ["دل آرا", "دلارا"],
    ["دل آرام", "دلارام"], ["دل آویز", "دلاویز"], ["فنا وری", "فناوری"],
    ["به بود", "بهبود"], ["به داد", "بهداد"], ["به داری", "بهداری"],
    ["به داشت", "بهداشت"], ["به دان", "بهدان"], ["به دخت", "بهدخت"],
    ["به دین", "بهدین"], ["به روز", "بهروز"], ["به روش", "بهروش"],
    ["به زراعی", "بهزراعی"], ["به زیستی", "بهزیستی"], ["به ساز", "بهساز"],
    ["به کیش", "بهکیش"], ["به گزینی", "بهگزینی"], ["به گویی", "بهگویی"],
    ["به نام", "بهنام"], ["به آذین", "به‌آذین"], ["به آفرید", "به‌آفرید"],
    ["به آوا", "به‌آوا"], ["به آیین", "به‌آیین"], ["به افزار", "به‌افزار"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("keeps page-64 lexicalized exceptions as context-sensitive suggestions", () => {
  const examples = [
    ["آب خیز", "آبخیز"], ["آب دار", "آبدار"], ["آتش بار", "آتشبار"],
    ["آش پز", "آشپز"], ["استان دار", "استاندار"], ["بخش دار", "بخشدار"],
    ["بنک دار", "بنکدار"], ["پاس دار", "پاسدار"], ["جان باز", "جانباز"],
    ["حساب دار", "حسابدار"], ["راه دار", "راهدار"], ["رگ بار", "رگبار"],
    ["رنگ رز", "رنگرز"], ["زه تاب", "زهتاب"], ["سال گرد", "سالگرد"],
    ["سال نما", "سالنما"], ["فرمان دار", "فرماندار"], ["که ربا", "کهربا"],
    ["مه تاب", "مهتاب"], ["ول گرد", "ولگرد"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("automatically corrects mandatory forms for the page-64–65 linker and repetition examples", () => {
  const examples = [
    ["پول مول", "پول‌مول"], ["پول و پله", "پول‌وپله"],
    ["دم و دستگاه", "دم‌ودستگاه"], ["دنگ و فنگ", "دنگ‌وفنگ"],
    ["شلوغ پلوغ", "شلوغ‌پلوغ"],
    ["بیخ تاب بیخ", "بیخ‌تابیخ"], ["تنگا تنگ", "تنگاتنگ"],
    ["دم ادم", "دمادم"], ["رنگا رنگ", "رنگارنگ"], ["لبا لب", "لبالب"],
    ["مالا مال", "مالامال"], ["آب و هوا", "آب‌وهوا"], ["بر و رو", "بَرورو"],
    ["پر و بال", "پروبال"], ["پر و پیمان", "پُروپیمان"],
    ["حدود و ثغور", "حدودوثغور"], ["حیص و بیص", "حیص‌وبیص"],
    ["دور و بر", "دوروبر"], ["رتق و فتق", "رتق‌وفتق"], ["رفت و آمد", "رفت‌وآمد"],
    ["رفع و رجوع", "رفع‌ورجوع"], ["غث و سمین", "غثّ‌وسمین"],
    ["کم و کاست", "کم‌وکاست"], ["مور و ملخ", "موروملخ"],
    ["هست و نیست", "هست‌ونیست"], ["پشتک وارو", "پشتک‌وارو"],
    ["سبک سنگین", "سبک‌سنگین"], ["سنگین رنگین", "سنگین‌رنگین"],
    ["عجیب غریب", "عجیب‌غریب"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "error", input);
    assert.ok(byRule(result)[0].autoFix, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 1, input);
  }
});

test("offers review-only suggestions for the page-66 Arabic idiomatic expressions", () => {
  const examples = [
    ["اعلی الله مقامه", "اعلی‌الله‌مقامه"], ["اعلی النهایه", "اعلی‌النهایه"],
    ["اعلی علیین", "اعلی‌علیین"], ["اعوذ بالله", "اعوذبالله"],
    ["الله اعلم", "الله‌اعلم"], ["الی غیر النهایه", "الی‌غیرالنهایه"],
    ["الی ماشاءالله", "الی‌ماشاءالله"], ["ام الخبائث", "ام‌الخبائث"],
    ["ام الفساد", "ام‌الفساد"], ["ام القری", "ام‌القری"], ["ام الکتاب", "ام‌الکتاب"],
    ["ان شاء الله", "ان‌شاءالله"], ["باری تعالی", "باری‌تعالی"],
    ["بسمه تعالی", "بسمه‌تعالی"], ["باسمه تعالی", "باسمه‌تعالی"],
    ["تبارک الله", "تبارک‌الله"], ["تبارک و تعالی", "تبارک‌وتعالی"],
    ["توکلت علی الله", "توکلت‌علی‌الله"], ["حبل الله", "حبل‌الله"],
    ["حبل المتین", "حبل‌المتین"], ["حبة الحوا", "حبة‌الحوا"],
    ["حبة القلب", "حبة‌القلب"], ["حبة الماء", "حبة‌الماء"],
    ["حجت الحق", "حجت‌الحق"], ["حجت الله", "حجت‌الله"],
    ["حجة الوداع", "حجة‌الوداع"], ["حجر الاسود", "حجرالاسود"],
    ["حدود الله", "حدودالله"], ["حق تعالی", "حق‌تعالی"],
    ["حمالة الحطب", "حمالة‌الحطب"], ["دار السلام", "دارالسلام"],
    ["دار الشفا", "دارالشفا"], ["دار المؤمنین", "دارالمؤمنین"],
    ["دامت افاضاته", "دامت‌افاضاته"], ["دامت برکاته", "دامت‌برکاته"],
    ["دامت توفیقاته", "دامت‌توفیقاته"], ["ذوالجلال والاکرام", "ذوالجلال‌والاکرام"],
    ["رحمه الله", "رحمه‌الله"], ["سمعاً و طاعتاً", "سمعاًوطاعتاً"],
    ["سید السادات", "سیدالسادات"], ["سید الشهدا", "سیدالشهدا"],
    ["صح ذلک", "صح‌ذلک"], ["صریح اللهجه", "صریح‌اللهجه"],
    ["صعب الحصول", "صعب‌الحصول"], ["علی ای حال", "علی‌ای‌حال"],
    ["علی هذا", "علی‌هذا"], ["ماشاء الله", "ماشاءالله"],
    ["مع ذلک", "مع‌ذلک"], ["مع هذا", "مع‌هذا"], ["من بعد", "من‌بعد"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("offers review-only suggestions for the page-65 prefixed verb examples", () => {
  const examples = [
    ["به در بردن", "به‌دربردن"], ["به در برد", "به‌دربُرد"],
    ["به در نبرد", "به‌درنبُرد"], ["به در می برد", "به‌درمی‌برد"],
    ["به در نمی برد", "به‌درنمی‌برد"],
    ["در گرفتن", "درگرفتن"], ["در گرفت", "درگرفت"], ["در نگرفت", "درنگرفت"],
    ["در می گرفت", "درمی‌گرفت"], ["در نمی گرفت", "درنمی‌گرفت"],
    ["فرا گرفتن", "فراگرفتن"], ["فرا گرفت", "فراگرفت"],
    ["فرا نگرفت", "فرانگرفت"], ["فرا بگیرد", "فرابگیرد"],
    ["فرا نگیرد", "فرانگیرد"], ["فرا می گیرد", "فرامی‌گیرد"],
    ["فرا نمی گیرد", "فرانمی‌گیرد"],
    ["ور آمدن", "ورآمدن"], ["ور آمد", "ورآمد"], ["ور نیامد", "ورنیامد"],
    ["ور می آید", "ورمی‌آید"], ["ور نمی آید", "ورنمی‌آید"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(byRule(result)[0].severity, "suggestion", input);
    assert.equal(byRule(result)[0].autoFix, null, input);
    assert.deepEqual(byRule(result)[0].replacements, [expected], input);
    assert.equal(result.fixes.length, 0, input);
  }
});

test("preserves the canonical lexicalized forms listed on printed page 65", () => {
  const input = [
    "بازیکن", "کامران", "لاشخور", "پروتگان", "ژنگان",
    "وبگاه", "یونپار", "یونگان", "کَم‌کَمک"
  ].join("، ");
  assert.equal(byRule(run(input)).length, 0);
});

test("keeps the auxiliary verb constructions on printed page 66 fully spaced", () => {
  const input = [
    "باز باید گرداند", "باز نباید گرداند", "باز می‌توانست ایستاد",
    "باز نمی‌توانست ایستاد", "باز نتوانست گردانید", "باز نشاید گفت",
    "بر نتوان انداخت", "بر نشاید خاست", "به‌در خواهد بُرد",
    "به‌در نخواهد بُرد", "در خواهد گرفت", "در نخواهد گرفت",
    "فرا خواهد گرفت", "فرا نخواهد گرفت", "فرو خواهد نشست",
    "فرو نخواهد نشست", "ور خواهد آمد", "ور نخواهد آمد"
  ].join("، ");
  assert.equal(byRule(run(input)).length, 0);
});

test("preserves full-space repetitions and rejects unsupported lookalikes", () => {
  const input = "خیس خیس، داغ داغ، بین تاریخ، رأی آور، مشتق بار";
  assert.equal(byRule(run(input)).length, 0);
});

test("automatically fixes the explicitly listed proper-name constructions", () => {
  const input = "محمد‌بن زکریای رازی، ابن سینا و حسین بن‌علی";
  const result = run(input);
  assert.equal(byRule(result).length, 3);
  assert.ok(byRule(result).every((item) => item.severity === "error" && item.autoFix));
  assert.equal(byRule(result).find((item) => item.text === "ابن سینا").replacements[0], "ابن‌سینا");
  assert.equal(result.fixes.length, 3);
  assert.equal(applyFixes(input, result.fixes), "محمد بن زکریای رازی، ابن‌سینا و حسین بن علی");
  assert.equal(byRule(run("محمد بن علی")).length, 0);
});

test("automatically fixes all explicitly listed page 36 name forms", () => {
  const examples = [
    ["ابا عبدالله", "اباعبدالله"], ["ابن سینا", "ابن‌سینا"],
    ["ابو القاسم", "ابوالقاسم"], ["ابو طالب", "ابوطالب"],
    ["ابو عبید جوزجانی", "ابوعبید جوزجانی"], ["ابو علی", "ابوعلی"],
    ["بو علی", "بوعلی"], ["ابو نصر فارابی", "ابونصر فارابی"],
    ["ابی عبدالله", "ابی‌عبدالله"], ["ام سلمه", "ام‌سلمه"],
    ["ام البنین", "ام‌البنین"], ["بو الوفای خوارزمی", "بوالوفای خوارزمی"],
    ["بنت الهدی", "بنت‌الهدی"],
    ["محمد‌بن زکریای رازی", "محمد بن زکریای رازی"],
    ["محمد بن‌زکریای رازی", "محمد بن زکریای رازی"],
    ["محمد‌ابن زکریای رازی", "محمد ابن زکریای رازی"],
    ["محمد ابن‌زکریای رازی", "محمد ابن زکریای رازی"],
    ["حسین‌بن علی", "حسین بن علی"], ["حسین بن‌علی", "حسین بن علی"],
    ["حسین‌ابن علی", "حسین ابن علی"], ["حسین ابن‌علی", "حسین ابن علی"],
    ["فاطمه‌بنت رسول‌الله", "فاطمه بنت رسول‌الله"],
    ["فاطمه بنت‌رسول‌الله", "فاطمه بنت رسول‌الله"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    const reports = byRule(result);
    assert.equal(reports.length, 1, input);
    assert.equal(reports[0].severity, "error", input);
    assert.ok(reports[0].autoFix, input);
    assert.equal(reports[0].replacements[0], expected, input);
    assert.equal(result.fixes.length, 1, input);
  }
  assert.equal(byRule(run("ابن علی، ابو کتاب، بنت مدرسه")).length, 0);
});

test("covers every explicit prefix example from printed pages 37–38", () => {
  const examples = [
    ["ابر رسانا", "ابررسانا"], ["ارتا دندانپزشکی", "ارتادندان‌پزشکی"],
    ["بین رشته‌ای", "بینارشته‌ای"], ["بین‌رشته‌ای", "بینارشته‌ای"],
    ["با قاعده", "باقاعده"], ["باز آفرینی", "بازآفرینی"], ["بر آورد", "برآورد"],
    ["پاد زهر", "پادزهر"], ["پرا شنوی", "پراشنوی"], ["پیرا پزشکی", "پیراپزشکی"],
    ["پیشا تولدی", "پیشاتولدی"], ["پسا تحریم", "پساتحریم"], ["ترا کنش", "تراکنش"],
    ["چند منظوره", "چندمنظوره"], ["در خواست", "درخواست"], ["دگر دیسی", "دگردیسی"],
    ["رایان نامه", "رایانامه"], ["زیر مجموعه", "زیرمجموعه"], ["فرا جناحی", "فراجناحی"],
    ["فرا یند", "فرایند"], ["فرو مایه", "فرومایه"], ["ناخود آگاه", "ناخودآگاه"],
    ["وا کنش", "واکنش"], ["ورد ست", "وردست"],
    ["برون مرزی", "برون‌مرزی"], ["برونمرزی", "برون‌مرزی"],
    ["بوم شناسی", "بوم‌شناسی"], ["بومشناسی", "بوم‌شناسی"],
    ["تک درس", "تک‌درس"], ["تکدرس", "تک‌درس"],
    ["درون مداری", "درون‌مداری"], ["درونمداری", "درون‌مداری"],
    ["زیست فناوری", "زیست‌فناوری"], ["زیستفناوری", "زیست‌فناوری"],
    ["میان واکه‌ای", "میان‌واکه‌ای"], ["میانواکه‌ای", "میان‌واکه‌ای"],
    ["نیم بند", "نیم‌بند"], ["نیمبند", "نیم‌بند"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(applyFixes(input, result.fixes), expected, input);
  }
});

test("writes «گیاه‌شناس» with a half-space as required by the verbal-stem compound rule", () => {
  const input = "گیاه شناس، گیاهشناس";
  const result = run(input);
  assert.equal(byRule(result).length, 2);
  assert.equal(applyFixes(input, result.fixes), "گیاه‌شناس، گیاه‌شناس");
  assert.ok(byRule(result).every((item) => item.source.locator.includes("۶۱")));
});

test("covers the explicit «به» compounds from printed page 38 only", () => {
  const examples = [
    ["به خصوص", "به‌خصوص"], ["به سختی", "به‌سختی"],
    ["به محض", "به‌محض"], ["به موجب", "به‌موجب"], ["به جهت", "به‌جهت"]
  ];
  for (const [input, expected] of examples) {
    const result = run(input);
    assert.equal(byRule(result).length, 1, input);
    assert.equal(applyFixes(input, result.fixes), expected, input);
  }
  assert.equal(byRule(run("به خانه، به مدرسه، به دلیل")).length, 0);
});

test("does not report canonical examples", () => {
  const input = "این‌طور، اینجا، آنجا، هرکدام، هیچ‌کس، این‌که، آن‌که، ابنسینا، محمد بن علی، جشنواره";
  assert.equal(run(input).diagnostics.length, 0);
});

test("preserves punctuation and UTF-16 offsets", () => {
  const input = "😀 (این طور)، اما به خصوص!";
  const result = run(input);
  assert.equal(
    applyFixes(input, result.fixes),
    "😀 (این‌طور)، اما به‌خصوص!"
  );
  for (const item of byRule(result)) {
    assert.equal(input.slice(item.start, item.end), item.text);
  }
});

test("supports typing and review modes without mutating input", () => {
  const input = "این طور";
  assert.equal(run(input, "typing").diagnostics.length, 1);
  assert.equal(run(input, "review").diagnostics.length, 1);
  assert.equal(input, "این طور");
});

test("prevents the general می rule from partially fixing a listed prefixed verb", () => {
  const input = "فرا می گیرد";
  const result = analyzeExperimentalText(input, { mode: "review" });
  assert.equal(applyFixes(input, result.fixes), input);
  const item = result.diagnostics.find((diagnostic) => diagnostic.ruleId === fixedCompoundsRule.id);
  assert.ok(item);
  assert.equal(item.severity, "suggestion");
  assert.equal(item.autoFix, null);
  assert.deepEqual(item.replacements, ["فرامی‌گیرد"]);
});

test("registers the rule in the experimental engine for review and typing", () => {
  assert.ok(experimentalRules.some((rule) => rule.id === fixedCompoundsRule.id));
  for (const mode of ["review", "typing"]) {
    const result = analyzeExperimentalText("جشن واره", { mode });
    const reports = result.diagnostics.filter((item) => item.ruleId === fixedCompoundsRule.id);
    assert.equal(reports.length, 1, mode);
    assert.equal(reports[0].replacements[0], "جشنواره", mode);
  }
});

test("honors registry settings when disabled", () => {
  assert.equal(run("این طور و جشن واره", "review", false).diagnostics.length, 0);
});

test("uses the rulebook as the source for every correction", () => {
  for (const item of byRule(run("این طور، ابن سینا، جشن واره"))) {
    assert.equal(item.source.title, "دستور خطّ فارسی (ویراست دوم)");
    assert.ok(item.source.locator);
  }
});

test("does not match fixed examples inside a ZWNJ-connected word", () => {
  assert.equal(byRule(run("پیش‌این طور؛ پیش‌بهانه گیر")).length, 0);
  assert.equal(byRule(run("پیش‌کم کمک")).length, 0);
  assert.equal(byRule(run("خیس خیس، داغ داغ")).length, 0);
  assert.equal(byRule(run("حوال‌جات، سبزی‌جات، قبال‌جات، کارخان‌جات")).length, 0);
});

test("preserves explicitly accepted multiple forms and does not normalize between them", () => {
  const input = "بزرگوار، خانوار، راهوار، رهوار، سوگوار، شاهوار، شهوار، عیالوار، ماهوار، پریوش، مهوش، آیینمند، آیین‌مند، پرستشگر، پرستش‌گر، پیشباز، پیشواز";
  assert.equal(byRule(run(input)).length, 0);
});

test("preserves the book's joined lexicalized exceptions on pages 63–64", () => {
  const input = "آبخیز، آبدار، آتشبار، آشپز، استاندار، بازیکن، بخشدار، بنکدار، پاسدار، جانباز، حسابدار، راهدَار، رگبار، رنگرز، زهتاب، سالگرد، سالنما، فرماندار، کامران، کهربا، لاشخور، مهتاب، ولگرد، چنو، سکنجبین، سیصد، شاهسپرم، کمابیش، نستعلیق، ولنگاری، هشیار، همو";
  assert.equal(byRule(run(input)).length, 0);
});


test("preserves the full spaces required in book titles on page 66", () => {
  const input = "تجارب الامم، تذکرة الاولیاء، حدیقة الحقیقه، درة التاج، مجالس النفائس، نهج البلاغه";
  assert.equal(byRule(run(input)).length, 0);
});
