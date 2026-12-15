/* SPDX-License-Identifier: GPL-3.0-or-later
 * Pronunciation classifications derived from Tihu's tihu.demo.dict.
 * Orthographic examples and suffix-giy mappings are independently encoded
 * from the Academy's Dastour-e Khat (new edition), page 46.
 */
"use strict";

const { createLexicon } = require("../lexicon.js");

const sources = Object.freeze([
  {
    "id": "academy-orthography-1401",
    "title": "دستور خط فارسی (ویرایش جدید)",
    "license": "Copyrighted reference; only independently encoded factual classifications and short headword examples are included",
    "url": "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf",
    "version": "۱۴۰۱",
    "attribution": "فرهنگستان زبان و ادب فارسی"
  },
  {
    "id": "tihu-persian-pronunciation-dictionary",
    "title": "Tihu Persia Dictionary",
    "license": "GPL-3.0-or-later",
    "url": "https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict",
    "version": "v2.0 demo dictionary snapshot 614c2826241c9494793c6645a0917ccf9ea8fa35",
    "attribution": "Tihu NLP؛ دادهٔ تلفظ از tihu.demo.dict و جدول واج‌ها از tihu.phones"
  }
]);
const entries = Object.freeze([
  {
    "form": "آستانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آلوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آماده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آمده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آنچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آنکه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آورده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "آگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "آینده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اجازه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اداره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ادامه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ارائه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ارایه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "استفاده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اشاره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اشتباه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "اضافه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "افتاده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "افزوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "البته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "القاعده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "امروزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اندازه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اندیشه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "انگیزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اگرچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ایده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ایستگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "اینکه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "اینگونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "این‌گونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "باره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "باشگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "بالاخره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "برجسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "برده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "برعهده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "برنامه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "برگزیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بزرگراه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "بسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بشکه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بقیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بلکه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "به",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بهانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بهره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "به‌طوری‌که",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "به‌ویژه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بودجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بویژه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بی علاقه گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "بی‌علاقگی"
    }
  },
  {
    "form": "بیانیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "بیمه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "تازه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "تجربه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ترجمه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ترکیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "تغذیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "توانسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "توجیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "توسعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "توصیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جامعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جانبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جایزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جایگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "جبهه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جزیره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جشنواره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جلسه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جمعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جمله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "جمله گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "جملگی"
    }
  },
  {
    "form": "جنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "حادثه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "حاشیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "حرفه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "حمله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "حوزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "خارجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "خانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "خانه گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "خانگی"
    }
  },
  {
    "form": "خانواده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "خاورمیانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "خواسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "داده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دادگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "داشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دانشکده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دانشگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "درباره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "درجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دروازه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دستگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "دقیقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 2,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "دهنده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دهه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دوباره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دوره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دوشنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "دیدگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "ذخیره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رابطه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "راننده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "راه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "رایانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رتبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رسانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رسیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "رفاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "رفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 2,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "روبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "رودخانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "روزانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "روزنامه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "روزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "ambiguous",
      "pronunciationCount": 2,
      "pronunciationEndings": "e|h"
    }
  },
  {
    "form": "روسیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ریشه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زاده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زباله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زلزله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زمینه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "زنده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سابقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ساخته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ساده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سالانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ساله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سایه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ستاره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سرمایه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سه‌شنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سپرده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "سیاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "شاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "شایسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 2,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "شبکه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شبیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "شده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شعبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شماره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شناخته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "شیوه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "صحنه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "صرفه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "صفحه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ضربه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "طبقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "عرصه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "عرضه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "عقیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "علاقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "علاوه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "علیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "عمده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "عهده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "فاصله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "فرانسه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "فرسوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "فرمانده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "فرودگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "فلسفه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "فوق‌العاده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "قطعنامه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "قطعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "لایحه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "لحظه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "لوله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ماده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مانده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ماه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "ماهه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مبارزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "متاسفانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مجموعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "محاکمه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "محدوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مدرسه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مدیره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "مذاکره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مراجعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مرحله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مسئله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مسابقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مساله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مشابه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "مشاهده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مصاحبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مطالعه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مقابله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مقاله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مقایسه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "منطقه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "مواجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "موزه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "میوه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ناحیه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نامه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نبوده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نتیجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نحوه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نداشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نسخه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نشانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نشده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نقشه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نقطه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نمایشگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "نماینده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نموده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نمونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "ambiguous",
      "pronunciationCount": 2,
      "pronunciationEndings": "a|h"
    }
  },
  {
    "form": "نوشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نویسنده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نکته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نکرده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "نگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "نیمه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هرچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هرگونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هزینه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "هفته گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "هفتگی"
    }
  },
  {
    "form": "همراه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "همه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "همه گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "همگی"
    }
  },
  {
    "form": "همواره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "همیشه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "همیشه گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "همیشگی"
    }
  },
  {
    "form": "هنگامی‌که",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "وابسته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "واسطه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "واژه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "وجه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "ورزشگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "وزارتخانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "وسیله",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "وظیفه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "وعده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ویژه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "ویژه گی",
    "sourceId": "academy-orthography-1401",
    "features": {
      "suffixGiyReplacement": "ویژگی"
    }
  },
  {
    "form": "پایه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پایگاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "پدیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پذیرفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پرداخته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پرده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پرونده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پروژه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پنجشنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پیاده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پیشرفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "پیچیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "چنانچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "چه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "چهارشنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "چهره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "چگونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کارخانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کتابخانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کرده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 2,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کشیده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کمیته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کننده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کنگره",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "که",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "کوتاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "کوچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گاه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "گذاشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گذشته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گرفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گره",
    "sourceId": "academy-orthography-1401",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "academy-example"
    }
  },
  {
    "form": "گروه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "pronounced",
      "pronunciationCount": 1,
      "pronunciationEndings": "h"
    }
  },
  {
    "form": "گرچه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گسترده",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گفته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گوشه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "گونه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "یارانه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "یافته",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  },
  {
    "form": "یکشنبه",
    "sourceId": "tihu-persian-pronunciation-dictionary",
    "features": {
      "finalHe": "silent",
      "pronunciationCount": 1,
      "pronunciationEndings": "e"
    }
  }
]);

const finalHeLexicon = createLexicon({ sources, entries });

module.exports = {
  finalHeLexicon
};
