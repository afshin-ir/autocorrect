# اعلان منابع ثالث

## Tihu Persia Dictionary

- پروژه: https://github.com/tihu-nlp/tihudict
- نسخهٔ مبنا: `614c2826241c9494793c6645a0917ccf9ea8fa35`
- فایل‌های همراه: `third_party/tihu/tihu.demo.dict` و `third_party/tihu/tihu.phones`
- مجوز: GNU GPL-3.0-or-later؛ متن کامل در `LICENSES/GPL-3.0-or-later.txt`.
- از این داده برای استخراج ویژگی آوایی هاء پایانی استفاده شده است. فایل مشتق‌شده `core/data/final-he-lexicon.js` نیز GPL-3.0-or-later است.
- این زیرمجموعهٔ نمایشی کامل نیست؛ روش استخراج و محدودیت‌ها در `third_party/tihu/README.md` و `docs/indefinite-ya-rule-policy.md` توضیح داده شده‌اند.

سیاست رسم‌الخط از دستور خط فرهنگستان گرفته شده است؛ Tihu فقط شاهد تلفظی فراهم می‌کند.

## Vajban-derived copula rule

The adapter `core/rules/copula-attachment.js` is adapted from:

- Project: Vajban 1.24.0
- Upstream files: `packages/textlint-rule-preset-farhangestan/src/rules/copula-attachment.ts` and the verb-form helper in `packages/textlint-rule-preset-farhangestan/src/rules/mi-prefix.ts`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Copyright: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
- License: PolyForm Noncommercial 1.0.0
- License URL: https://polyformproject.org/licenses/noncommercial/1.0.0
- Required Notice: `Required Notice: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)`

The complete notice and license URL are included in `licenses/vajban/LICENSE`. The adapted code and its selected final-heh classifications are not relicensed under the repository's MPL-2.0 license. They retain their separate PolyForm Noncommercial terms.

The rule refers to *دستور خط فارسی (ویراست جدید)*, فرهنگستان زبان و ادب فارسی، ۱۴۰۱، صفحات چاپی ۴۲، ۴۴ و ۴۶. Academy-derived orthographic classifications remain separately attributed and are used under the noncommercial conditions stated in the upstream Vajban notices. No Academy dictionary file is bundled by this adapter.

The adapter uses the existing Tihu-derived pronunciation classifications only through the already documented `final-he-lexicon.js` data. Those entries remain GPL-3.0-or-later as stated above; diagnostics that rely on them carry the Tihu attribution.

## Hazm known-word data

- Project: [Hazm](https://github.com/roshan-research/hazm)
- Upstream source: Vajban 1.24.0, `packages/textlint-rule-preset-farhangestan/src/dict/hazm-words.json`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Included files: `core/data/hazm-words.json` (27,071 word forms) and `core/data/hazm-verbs.json` (present/past verb stems).
- Copyright: Copyright (c) 2013 Alireza Nourian
- License: MIT; full text in `LICENSES/Hazm-MIT.txt`

The word list is used only as a conservative known-word gate for the Vajban-derived copula adapter. The list is distributed unchanged; the MIT copyright and permission notice are retained. The Vajban-derived rule code remains separately licensed under PolyForm Noncommercial 1.0.0.

## فرهنگ املایی خط فارسی

- اثر مرجع: «فرهنگ املایی خط فارسی»، تألیف علی‌اشرف صادقی و زهرا زندی‌مقدم، ۱۳۹۲.
- دادهٔ استخراج‌شده در `data/culture-spellings.json`: ۳۰٬۸۶۷ صورت یکتای واژگانی؛ این داده با فهرست چنداملاییِ ویراست دوم کتاب دستور خطّ فارسی یکی نیست.
- کاربرد در افزونه: منبع اختیاریِ پیشنهاد بازبینی؛ پیش‌فرض خاموش و بدون اصلاح خودکار. پیشنهادها حکم هنجاری مستقل ایجاد نمی‌کنند.
- مبنای استفاده: طبق اعلام نگه‌دارندهٔ پروژه، فرهنگستان زبان و ادب فارسی اجازهٔ استفاده از این فرهنگ را در برنامه‌های غیرتجاری داده است. افزونهٔ دستورخط رایگان و غیرتجاری توزیع خواهد شد و استفاده از داده در همین چارچوب محدود می‌ماند.
- تفکیک مجوز: این اجازهٔ استفاده، مجوز MPL-2.0 مخزن نیست و به داده تعمیم داده نمی‌شود؛ داده همچنان با انتساب مستقل به صاحبان اثر نگهداری می‌شود.
- مستندسازی: در زمان ثبت این اعلان، متن مکتوب اجازه و جزئیات دقیق شروط آن در مخزن بایگانی نشده است؛ بنابراین این توضیح گزارش مبنای اعلام‌شدهٔ پروژه است، نه ادعای داشتن مجوز آزاد یا اجازهٔ استفادهٔ تجاری.

## Vajban-derived final-heh and explicit ezafe rules

- Project: Vajban 1.24.0; upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`.
- Adapted rule files: `core/rules/final-he.js` and `core/rules/ezafe-he.js`; shared classifier: `core/final-he.js`.
- Copyright: Copyright (c) 2026 Navid Berahmand (https://berahmand.com).
- License: PolyForm Noncommercial 1.0.0; full license and required notice are preserved in `licenses/vajban/LICENSE`.
- The adapters are limited to the deterministic forms supported by the second edition of the Academy orthography book (pp. 45–47): possessive suffixes after pronounced final heh and explicit ezafe markers after silent or pronounced final heh. The classifier uses the existing Tihu pronunciation lexicon, with a closed set of pronounced-heh examples taken from the Academy tables. It does not infer missing ezafe or plural-g forms. The statistical missing-ezafe model is not used by these rules and is not connected to live correction.
