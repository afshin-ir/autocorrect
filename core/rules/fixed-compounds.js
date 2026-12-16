"use strict";

const SOURCE_P35_36 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۳۵–۳۶، فاصله‌گذاری واژه‌های دستوری و ترکیب‌های واژگانی‌شده",
  url: "https://apll.ir/wp-content/uploads/2023/07/Dastour-e-Khat-17.04.1402.pdf"
});
const SOURCE_P37 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۳۷، نام‌ها و ترکیب‌های خاص",
  url: SOURCE_P35_36.url
});
const SOURCE_P37_38 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۳۷–۳۸، نمونه‌های پیشوندی و ترکیبی",
  url: SOURCE_P35_36.url
});
const SOURCE_P39 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۳۹، ساخت‌های دارای «به»",
  url: SOURCE_P35_36.url
});
const SOURCE_P61_66 = Object.freeze({
  title: "دستور خط فارسی (ویراست جدید)",
  publisher: "فرهنگستان زبان و ادب فارسی",
  locator: "ص ۶۱–۶۶، نمونه‌های ترکیب و پسوند",
  url: SOURCE_P35_36.url
});

const BOUNDARY = "(^|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const END = "(?=$|[^\\p{L}\\p{M}\\p{N}_\\u200c])";
const LEXICALIZED_ANY_WORDS = new Set([
  "هرآینه", "هرازگاهی", "هرچند", "هرطور", "هرکدام", "هرکس", "هرکه", "هرگاه", "هرگونه", "هریک"
]);
const FIXED_ZWNJ_WORDS = new Set([
  "این‌طور", "آن‌طور", "این‌گونه", "آن‌گونه", "همان‌جا", "همین‌جا", "همان‌جور", "همین‌جور",
  "همان‌که", "همین‌که", "همان‌گونه", "همین‌گونه", "چنان‌که", "چون‌که",
  "هیچ‌کدام", "هیچ‌کس", "هیچ‌گاه", "هیچ‌گونه", "هیچ‌یک"
]);

const CORRECTIONS = Object.freeze([
  // Printed pages 35–36. The rule for «را» is intentionally not generalized:
  // «مرا» and «چرا» are lexical/semantic exceptions, so suffix guessing is unsafe.
  ...[
    ["این طور", "این‌طور"], ["اینطور", "این‌طور"], ["آن طور", "آن‌طور"], ["آنطور", "آن‌طور"], ["آنگونه", "آن‌گونه"],
    ["این جا", "اینجا"], ["این‌جا", "اینجا"], ["آن جا", "آنجا"], ["آن‌جا", "آنجا"],
    ["آن چه", "آنچه"], ["آن‌چه", "آنچه"], ["چنان چه", "چنانچه"],
    ["آن گونه", "آن‌گونه"], ["این گونه", "این‌گونه"], ["اینگونه", "این‌گونه"],
    ["همان جا", "همان‌جا"], ["همانجا", "همان‌جا"], ["همین جا", "همین‌جا"], ["همینجا", "همین‌جا"],
    ["همان جور", "همان‌جور"], ["همانجور", "همان‌جور"], ["همین جور", "همین‌جور"], ["همینجور", "همین‌جور"],
    ["همان که", "همان‌که"], ["همین که", "همین‌که"],
    ["همان گونه", "همان‌گونه"], ["همانگونه", "همان‌گونه"], ["همین گونه", "همین‌گونه"], ["همینگونه", "همین‌گونه"],
    ["چنان که", "چنان‌که"], ["چنانکه", "چنان‌که"], ["چون که", "چون‌که"], ["چونکه", "چون‌که"],
    ...["کدام", "کس", "گاه", "گونه", "یک"].flatMap((suffix) => [
      [`هیچ ${suffix}`, `هیچ‌${suffix}`],
      [`هیچ${suffix}`, `هیچ‌${suffix}`]
    ]),
    ["هر آینه", "هرآینه"], ["هر چند", "هرچند"], ["هر طور", "هرطور"],
    ["هر کدام", "هرکدام"], ["هر کس", "هرکس"], ["هر که", "هرکه"], ["هر گاه", "هرگاه"], ["هر گونه", "هرگونه"],
    ["هر از گاهی", "هرازگاهی"], ["هر‌ازگاهی", "هرازگاهی"], ["هر ازگاهی", "هرازگاهی"],
    ["هر یک", "هریک"], ["هر‌یک", "هریک"],
    ["چه طور", "چطور"], ["چه‌طور", "چطور"], ["چه قدر", "چقدر"], ["چه‌قدر", "چقدر"],
    ["چه گونه", "چگونه"], ["چه‌گونه", "چگونه"],
    ["ایخدا", "ای خدا"], ["ایکه", "ای که"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P35_36 })),

  // Printed page 37: proper names. Keep these as suggestions because their
  // interpretation depends on recognizing the complete personal/place name.
  ...[
    ["ابا عبدالله", "اباعبدالله"], ["ابن سینا", "ابن‌سینا"], ["ابو القاسم", "ابوالقاسم"],
    ["ابو طالب", "ابوطالب"], ["ابو عبید جوزجانی", "ابوعبید جوزجانی"],
    ["ابو علی", "ابوعلی"], ["بو علی", "بوعلی"], ["ابو نصر فارابی", "ابونصر فارابی"],
    ["ابی عبدالله", "ابی‌عبدالله"], ["ام سلمه", "ام‌سلمه"], ["ام البنین", "ام‌البنین"],
    ["بو الوفای خوارزمی", "بوالوفای خوارزمی"], ["بنت الهدی", "بنت‌الهدی"],
    ["محمد‌بن زکریای رازی", "محمد بن زکریای رازی"], ["محمد بن‌زکریای رازی", "محمد بن زکریای رازی"],
    ["محمد‌ابن زکریای رازی", "محمد ابن زکریای رازی"], ["محمد ابن‌زکریای رازی", "محمد ابن زکریای رازی"],
    ["حسین‌بن علی", "حسین بن علی"], ["حسین بن‌علی", "حسین بن علی"],
    ["حسین‌ابن علی", "حسین ابن علی"], ["حسین ابن‌علی", "حسین ابن علی"],
    ["فاطمه‌بنت رسول‌الله", "فاطمه بنت رسول‌الله"], ["فاطمه بنت‌رسول‌الله", "فاطمه بنت رسول‌الله"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P37, severity: "suggestion", autoFix: false
  })),

  // Printed pages 37–38: exact prefix examples.
  ...[
    ["ابر رسانا", "ابررسانا"], ["ارتا دندانپزشکی", "ارتادندان‌پزشکی"], ["ارتا دندان‌پزشکی", "ارتادندان‌پزشکی"], ["بین رشته‌ای", "بینارشته‌ای"], ["بین‌رشته‌ای", "بینارشته‌ای"],
    ["با قاعده", "باقاعده"], ["باز آفرینی", "بازآفرینی"], ["بر آورد", "برآورد"],
    ["پاد زهر", "پادزهر"], ["پرا شنوی", "پراشنوی"], ["پیرا پزشکی", "پیراپزشکی"],
    ["پیشا تولدی", "پیشاتولدی"], ["پسا تحریم", "پساتحریم"], ["ترا کنش", "تراکنش"],
    ["چند منظوره", "چندمنظوره"], ["در خواست", "درخواست"], ["دگر دیسی", "دگردیسی"],
    ["رایان نامه", "رایانامه"], ["زیر مجموعه", "زیرمجموعه"], ["فرا جناحی", "فراجناحی"],
    ["فرا یند", "فرایند"], ["فرو مایه", "فرومایه"], ["ناخود آگاه", "ناخودآگاه"],
    ["وا کنش", "واکنش"], ["ورد ست", "وردست"],
    ["برون مرزی", "برون‌مرزی"], ["برونمرزی", "برون‌مرزی"],
    ["بوم شناسی", "بوم‌شناسی"], ["بومشناسی", "بوم‌شناسی"],
    ["تک درس", "تک‌درس"], ["تکدرس", "تک‌درس"], ["درون مداری", "درون‌مداری"], ["درونمداری", "درون‌مداری"],
    ["زیست فناوری", "زیست‌فناوری"], ["زیستفناوری", "زیست‌فناوری"],
    ["میان واکه‌ای", "میان‌واکه‌ای"], ["میانواکه‌ای", "میان‌واکه‌ای"],
    ["نیم بند", "نیم‌بند"], ["نیمبند", "نیم‌بند"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P37_38 })),

  // Printed page 38: prefixoids ending in kasra are written attached.
  ...[
    ["سوء استفاده", "سوءاستفاده"], ["ضد زنگ", "ضدزنگ"], ["غیر اصولی", "غیراصولی"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P37_38 })),

  // Printed page 38: silent-heh prefixoids take a half-space.
  ...[
    ["پاره وقت", "پاره‌وقت"], ["نصفه کاره", "نصفه‌کاره"], ["نیمه تعطیل", "نیمه‌تعطیل"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P37_38 })),

  // Printed page 38: listed lexicalized پیش-/پس- compounds.
  // Keep these as review suggestions because a spaced sequence may be syntactically intended.
  ...[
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
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P37_38, severity: "suggestion", autoFix: false
  })),

  // Printed page 39: fixed Arabic prepositional forms and the fruit-name compound.
  ...[
    ["بال عکس", "بالعکس"], ["برأی العین", "برأی‌العین"],
    ["به ذاته", "بذاته"], ["به شخصه", "بشخصه"], ["به علاوه", "بعلاوه"],
    ["به عینه", "بعینه"], ["به نفسه", "بنفسه"], ["ما بازاء", "مابازاء"],
    ["به لیمو", "به‌لیمو"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P39, severity: "suggestion", autoFix: false
  })),

  // Printed page 39: combinations with «به».
  ...[
    ["به خصوص", "به‌خصوص"], ["به سختی", "به‌سختی"], ["به محض", "به‌محض"],
    ["به موجب", "به‌موجب"], ["به جهت", "به‌جهت"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P39 })),

  // Printed pages 61–66: explicit compound and suffix examples.
  ...[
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
    ["پایین پایین‌ها", "پایین‌پایین‌ها"], ["خط خطی", "خط‌خطی"], ["کم کم", "کم‌کم"],
    ["لنگ لنگان", "لنگ‌لنگان"], ["یکی یکی", "یکی‌یکی"],
    ["اخم آلود", "اخم‌آلود"], ["خواب آلود", "خواب‌آلود"], ["خنده آور", "خنده‌آور"],
    ["ره آورد", "ره‌آورد"], ["گله آمیز", "گله‌آمیز"], ["مه آلود", "مه‌آلود"],
    ["اندوه بار", "اندوه‌بار"], ["ریاضی دان", "ریاضی‌دان"], ["زبان شناس", "زبان‌شناس"],
    ["گیاه شناس", "گیاه‌شناس"], ["مشقت بار", "مشقت‌بار"], ["موسیقی دان", "موسیقی‌دان"],
    ["پاگون دار", "پاگون‌دار"], ["خوش پز", "خوش‌پُز"], ["شیک پوش", "شیک‌پوش"],
    ["دست به دست", "دست‌به‌دست"], ["جا به جا", "جابه‌جا"], ["جابه جا", "جابه‌جا"], ["جور وا جور", "جورواجور"], ["دم به دم", "دم‌به‌دم"], ["رو به رو", "روبه‌رو"],
    ["سر به سر", "سربه‌سر"], ["سر تا سر", "سرتاسر"], ["سرا سر", "سراسر"], ["گوش تا گوش", "گوش‌تاگوش"],
    ["لحظه به لحظه", "لحظه‌به‌لحظه"], ["مو به مو", "موبه‌مو"], ["دور ا دور", "دورادور"]
  ].map(([trigger, replacement]) => ({ trigger, replacement, source: SOURCE_P61_66 })),

  // Printed page 61: suffixes and compounds ending in silent heh.
  ...[
    ["پانزده گانه", "پانزده‌گانه"], ["پنج گانه", "پنج‌گانه"],
    ["ده گانه", "ده‌گانه"], ["سی ام", "سی‌ام"],
    ["سی امی", "سی‌امی"], ["سی امین", "سی‌امین"],
    ["دروازه بان", "دروازه‌بان"], ["دیوانه وار", "دیوانه‌وار"],
    ["زباله دان", "زباله‌دان"], ["علاقه مند", "علاقه‌مند"],
    ["الله زار", "الله‌زار"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  })),

  // Printed pages 61–62: listed joined exceptions and fixed suffix forms.
  ...[
    ["بزرگ‌وار", "بزرگوار"], ["سوگ‌وار", "سوگوار"],
    ["عیال‌وار", "عیالوار"], ["ماه‌وار", "ماهوار"],
    ["پری‌وش", "پریوش"], ["آب‌شار", "آبشار"], ["الف‌با", "الفبا"],
    ["دست‌آس", "دستاس"], ["پس آب", "پساب"], ["خوش آب", "خوشاب"], ["شب نم", "شبنم"], ["کوه پایه", "کوهپایه"],
    ["اخم آلو", "اخمالو"], ["خواب آلو", "خوابالو"],
    ["نما وا", "نماوا"], ["نما هنگ", "نماهنگ"],
    ["بی فام", "بی‌فام"], ["تک فام", "تک‌فام"], ["فام تن", "فام‌تن"],
    ["حوال‌جات", "حوالجات"], ["سبزی‌جات", "سبزیجات"],
    ["قبال‌جات", "قبالجات"], ["کارخان‌جات", "کارخانجات"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  })),

  // Printed page 64: exact اتباع compounds.
  ...[
    ["پول مول", "پول‌مول"], ["پول و پله", "پول‌وپله"],
    ["دم و دستگاه", "دم‌ودستگاه"], ["دنگ و فنگ", "دنگ‌وفنگ"],
    ["شلوغ پلوغ", "شلوغ‌پلوغ"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  })),

  // Printed page 64–65: repetitions and linker compounds.
  ...[
    ["کم کمک", "کم‌کمک"], ["بیخ تاب بیخ", "بیخ‌تابیخ"],
    ["تنگا تنگ", "تنگاتنگ"], ["دم ادم", "دمادم"],
    ["رنگا رنگ", "رنگارنگ"], ["لبا لب", "لبالب"], ["مالا مال", "مالامال"],
    ["آب و هوا", "آب‌وهوا"], ["بر و رو", "بَرورو"], ["پر و بال", "پروبال"],
    ["پر و پیمان", "پُروپیمان"], ["حدود و ثغور", "حدودوثغور"],
    ["حیص و بیص", "حیص‌وبیص"], ["دور و بر", "دوروبر"],
    ["رتق و فتق", "رتق‌وفتق"], ["رفت و آمد", "رفت‌وآمد"],
    ["رفع و رجوع", "رفع‌ورجوع"], ["غث و سمین", "غثّ‌وسمین"],
    ["کم و کاست", "کم‌وکاست"], ["مور و ملخ", "موروملخ"],
    ["هست و نیست", "هست‌ونیست"], ["پشتک وارو", "پشتک‌وارو"],
    ["سبک سنگین", "سبک‌سنگین"], ["سنگین رنگین", "سنگین‌رنگین"],
    ["عجیب غریب", "عجیب‌غریب"]
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  })),

  // Printed page 65: prefixed verbs; the intended construction is contextual.
  ...[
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
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  })),

  // Printed page 66: fixed Arabic expressions; review-only because their use is context-sensitive.
  ...[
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
  ].map(([trigger, replacement]) => ({
    trigger, replacement, source: SOURCE_P61_66, severity: "suggestion", autoFix: false
  }))
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function makeDiagnostic(inputText, start, end, replacement, source, options = {}) {
  const text = inputText.slice(start, end);
  if (!text || text === replacement) return null;
  const autoFix = options.autoFix === false
    ? null
    : { replacement, policy: "safe-only" };
  return {
    start,
    end,
    text,
    message: options.message || `طبق نمونهٔ دستور خط، صورت درست «${replacement}» است.`,
    replacements: [replacement],
    severity: options.severity || (autoFix ? "error" : "suggestion"),
    autoFix,
    source
  };
}

function collectExactCorrections(inputText) {
  const diagnostics = [];
  for (const entry of CORRECTIONS) {
    const pattern = new RegExp(BOUNDARY + escapeRegExp(entry.trigger) + END, "gu");
    for (const match of inputText.matchAll(pattern)) {
      const start = match.index + match[1].length;
      const end = start + entry.trigger.length;
      const report = makeDiagnostic(inputText, start, end, entry.replacement, entry.source, {
        severity: entry.severity,
        autoFix: entry.autoFix
      });
      if (report) diagnostics.push(report);
    }
  }
  return diagnostics;
}

function collectPrefixSpacingCorrections(inputText) {
  const diagnostics = [];
  const prefixPattern = new RegExp(
    BOUNDARY + "(هر|هیچ|همین|همان)\\u200c([\\p{L}\\p{M}]+)" + END,
    "gu"
  );
  for (const match of inputText.matchAll(prefixPattern)) {
    const prefix = match[2];
    const suffix = match[3];
    const start = match.index + match[1].length;
    const end = start + match[2].length + 1 + suffix.length;
    const whole = prefix + suffix;
    const canonical = prefix + "\u200c" + suffix;
    if (FIXED_ZWNJ_WORDS.has(canonical)) continue;
    const replacement = prefix === "همین" || prefix === "همان"
      ? prefix + " " + suffix
      : LEXICALIZED_ANY_WORDS.has(whole) ? whole : prefix + " " + suffix;
    const report = makeDiagnostic(inputText, start, end, replacement, SOURCE_P35_36);
    if (report) diagnostics.push(report);
  }

  const demonstrativePattern = new RegExp(
    BOUNDARY + "(این|آن)\\u200c([\\p{L}\\p{M}]+)" + END,
    "gu"
  );
  for (const match of inputText.matchAll(demonstrativePattern)) {
    const joined = match[2] + "\u200c" + match[3];
    if (FIXED_ZWNJ_WORDS.has(joined) || ["این‌که", "آن‌که", "آن‌چه", "این‌جا", "آن‌جا"].includes(joined)) continue;
    const start = match.index + match[1].length;
    const end = start + match[2].length + 1 + match[3].length;
    const report = makeDiagnostic(inputText, start, end, match[2] + " " + match[3], SOURCE_P35_36);
    if (report) diagnostics.push(report);
  }

  const vocativePattern = new RegExp(BOUNDARY + "ای\\u200c([\\p{L}\\p{M}]+)" + END, "gu");
  for (const match of inputText.matchAll(vocativePattern)) {
    const start = match.index + match[1].length;
    const end = start + 3 + match[2].length;
    const report = makeDiagnostic(inputText, start, end, "ای " + match[2], SOURCE_P35_36);
    if (report) diagnostics.push(report);
  }
  return diagnostics;
}

function analyzeFixedCompounds(inputText) {
  if (typeof inputText !== "string" || !inputText) return [];
  const diagnostics = [
    ...collectExactCorrections(inputText),
    ...collectPrefixSpacingCorrections(inputText)
  ];
  const seen = new Set();
  return diagnostics
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((item) => {
      const key = `${item.start}:${item.end}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const fixedCompoundsRule = Object.freeze({
  id: "fa.compounds.explicit-examples",
  category: "orthography",
  defaultEnabled: true,
  defaultSeverity: "error",
  source: SOURCE_P35_36,
  autoFixPolicy: "safe-only",
  modes: Object.freeze(["typing", "review"]),
  analyze: analyzeFixedCompounds
});

module.exports = {
  fixedCompoundsRule,
  analyzeFixedCompounds,
  CORRECTIONS,
  LEXICALIZED_ANY_WORDS,
  FIXED_ZWNJ_WORDS
};
