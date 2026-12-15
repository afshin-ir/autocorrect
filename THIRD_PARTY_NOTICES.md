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

## Vajban-derived ezafe model engine

- Project: [Vajban](https://github.com/NavidBerahmand/vajban), version 1.24.0
- Upstream files: `packages/textlint-rule-preset-farhangestan/src/util/ezafe-model.ts` and `packages/textlint-rule-preset-farhangestan/scripts/ezafe-model/features.py`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Adapted file: `core/ezafe-model.js`
- Copyright: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
- License: PolyForm Noncommercial 1.0.0
- Required Notice: `Required Notice: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)`

The module adapts tokenization, silent-heh candidate detection, contextual feature extraction, written/spoken verb tagging, and logistic scoring. The model weights are bundled separately in `core/data/ezafe-model.json`; the raw training corpus is not included. The code remains separately licensed under PolyForm Noncommercial 1.0.0 and is not relicensed under this repository's MPL-2.0 license. The required notice and license URL are preserved in `licenses/vajban/LICENSE`.

\n## Vajban ezafe model weights

- Project: [Vajban](https://github.com/NavidBerahmand/vajban), version 1.24.0
- Upstream file: `packages/textlint-rule-preset-farhangestan/src/dict/ezafe-model.json`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Included file: `core/data/ezafe-model.json`
- Declared training sources in the upstream model: Persian Wikipedia (CC BY-SA) and Persian blogs that consistently mark ezafe.
- The upstream training script reports blog/forum material from 314 domains. The repository snapshot does not clearly document permissions for all of those sources. The weights are included in this experimental branch at the maintainer's direction, with this provenance warning; inclusion here is not a representation that every upstream training source has a verified redistribution license.
- The raw blog/forum corpus is not included.
- The upstream JSON contains 37,437 feature weights plus a bias and Platt calibration parameters.

\n## Vajban ezafe model parity fixture

- Upstream file: `packages/textlint-rule-preset-farhangestan/test/fixtures/ezafe-parity.json`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Included file: `tests/fixtures/ezafe-parity.json`
- The fixture contains 352 Persian sentences and reference raw model scores generated by the upstream `make_parity_fixture.py` script. The script's sampled input is Persian Wikipedia text; the fixture is retained for differential regression testing and attributed to the upstream project and its declared Wikipedia source.

\n## Vajban manual ezafe labels used for evaluation

- Upstream files: `scripts/ezafe-model/hand-labels.jsonl` and `hand-labels-blog.jsonl`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba`
- Included as test-only fixtures under `tests/fixtures/`.
- These contain manually labelled contexts (300 Wikipedia-derived and 143 blog/forum examples), not the raw blog/forum corpus. The evaluation reconstructs current JavaScript feature vectors from all 443 contexts (300 Wikipedia-derived and 143 blog/forum) using the same context-window logic as upstream calibration, then applies a deterministic held-out split and fits its Platt scaler only on the training partition.
- Upstream used these labels during calibration, so the holdout is a reproducible diagnostic of the transferred model, not an entirely independent external benchmark. The serialized feature vectors also predate some later feature additions, so the results must not be treated as final production metrics.

\n## Evaluation report

- Detailed diagnostic results: `docs/ezafe-model-evaluation.md`
- The report uses 443 manually labelled contexts, a deterministic 335/108 split, and Platt recalibration fitted on the 335-example training partition. This is diagnostic only, not a fully independent benchmark, because the upstream project also used the same labels for calibration.
