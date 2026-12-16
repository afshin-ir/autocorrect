"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const data = require("../data/book-approved-spellings.json");

test("contains every general and proper-name appendix entry extracted from the Word tables", () => {
  assert.equal(data.schema_version, 1);
  assert.equal(data.general.length, 131);
  assert.equal(data.proper_names.length, 55);
  assert.equal(data.general.filter((entry) => entry.preferred.length === 1).length, 120);
  assert.equal(data.general.filter((entry) => entry.preferred.length > 1).length, 11);
  assert.equal(data.proper_names.filter((entry) => entry.preferred.length === 1).length, 40);
  assert.equal(data.proper_names.filter((entry) => entry.preferred.length > 1).length, 15);
  for (const entry of [...data.general, ...data.proper_names]) {
    assert.ok(Array.isArray(entry.forms) && entry.forms.length >= 2);
    assert.ok(Array.isArray(entry.preferred) && entry.preferred.length >= 1);
    assert.ok(entry.forms.every((form) => typeof form === "string" && form.length > 0));
    assert.ok(entry.preferred.every((form) => typeof form === "string" && form.length > 0));
    assert.equal(entry.autoFix, undefined, "appendix data must not silently authorize automatic correction");
  }
});

test("normalizes the trailing formatting ZWNJ in the نِق‌نِق preferred cell", () => {
  const entry = data.general.find((item) => item.forms.includes("نِق‌نِق"));
  assert.deepEqual(entry?.preferred, ["نِق‌نِق"]);
  assert.notEqual(entry?.preferred[0].codePointAt(entry.preferred[0].length - 1), 0x200c);
});

test("preserves entries for which the book explicitly accepts multiple forms", () => {
  const general = (forms) => data.general.find((entry) =>
    forms.every((form) => entry.forms.includes(form))
  );
  for (const forms of [
    ["تبرزد", "طبرزد"],
    ["توفان", "طوفان"],
    ["دایرة‌المعارف", "دائرة‌المعارف"],
    ["دُکمه", "دُگمه"],
    ["رتیل", "رطیل"],
    ["سرشک", "سرشگ"],
    ["نعنا", "نعناع"]
  ]) {
    const entry = general(forms);
    assert.ok(entry, forms.join("/"));
    assert.deepEqual(entry.preferred, forms);
  }
});

test("keeps semantic homographs as separate records rather than collapsing them", () => {
  const taraz = data.general.filter((entry) =>
    entry.forms.includes("تراز") && entry.forms.includes("طراز")
  );
  assert.equal(taraz.length, 2);
  assert.deepEqual(taraz.map((entry) => entry.preferred), [["تراز"], ["طراز"]]);
  assert.ok(taraz.every((entry) => entry.note));

  const taq = data.general.filter((entry) =>
    entry.forms.includes("تاق") && entry.forms.includes("طاق")
  );
  assert.equal(taq.length, 2);
  assert.deepEqual(taq.map((entry) => entry.preferred), [["طاق"], ["تاق"]]);

  const lut = data.proper_names.filter((entry) =>
    entry.forms.includes("لوت") && entry.forms.includes("لوط")
  );
  assert.equal(lut.length, 2);
  assert.deepEqual(lut.map((entry) => entry.preferred), [["لوت"], ["لوط"]]);
  assert.ok(lut.every((entry) => entry.note));
});

test("preserves exact proper-name spellings from the corrected Word table", () => {
  const savoj = data.proper_names.find((entry) => entry.forms.includes("ساوجبلاغ"));
  assert.deepEqual(savoj?.forms, ["ساوجبلاغ", "ساوجبلاق"]);
  assert.deepEqual(savoj?.preferred, ["ساوجبلاغ"]);
  const saghlab = data.proper_names.find((entry) => entry.forms.includes("سقلاب"));
  assert.deepEqual(saghlab?.forms, ["سقلاب", "صقلاب"]);
  assert.deepEqual(saghlab?.preferred, ["سقالب", "صقالب"]);
});

test("retains the book's historical and administrative cautions", () => {
  for (const [first, expected] of [
    ["استخر", "اصطخر"],
    ["استهبانات", "اصطهبانات"],
    ["توالش", "وزارت کشور"],
    ["سرپل‌زهاب", "وزارت کشور"]
  ]) {
    const entry = data.proper_names.find((item) => item.forms[0] === first);
    assert.ok(entry?.note?.includes(expected), first);
  }
  assert.ok(data.general.find((entry) => entry.forms.includes("پیشخوان")).note.includes("بسامد فراوان"));
  assert.ok(data.general.find((entry) => entry.forms.includes("دُکمه")).note.includes("گمه"));
});

test("preserves multiple preferred spellings in the proper-name appendix", () => {
  const find = (first) => data.proper_names.find((entry) => entry.forms[0] === first);
  for (const [first, preferred] of [
    ["آفریقا", ["آفریقا", "افریقا"]],
    ["بوذرجمهر", ["بوزرجمهر", "بوذرجمهر(ی)"]],
    ["آمریکا", ["آمریکا", "امریکا"]],
    ["تالش", ["تالش", "طالش"]],
    ["تخار", ["تخار", "طخار"]],
    ["تخارستان", ["تخارستان", "طخارستان"]],
    ["تسوج", ["تسوج", "طسوج"]],
    ["توالش", ["توالش", "طوالش"]],
    ["توس", ["توس", "طوس"]],
    ["تهماسب", ["تهماسب", "طهماسب"]],
    ["تهمورث", ["تهمورث", "طهمورث"]],
    ["سرپل‌زهاب", ["سرپل‌ذهاب", "سرپل‌زهاب"]],
    ["سقلاب", ["سقلاب", "صقلاب"]],
    ["صغری", ["صغری", "صغرا"]],
    ["کبری", ["کبری", "کبرا"]]
  ]) {
    const entry = find(first);
    assert.ok(entry, first);
    assert.deepEqual(entry.preferred, preferred, first);
  }
});
