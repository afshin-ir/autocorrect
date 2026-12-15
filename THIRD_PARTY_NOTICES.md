# Third-party notices

## Vajban-derived code

The rule adapter `core/rules/copula-attachment.js` is adapted from:

- Project: Vajban
- Upstream file: `packages/textlint-rule-preset-farhangestan/src/rules/copula-attachment.ts`
- Upstream commit: `9c40ace8a4a21fbabf018c7bb49790b491c9ccba` (Vajban 1.24.0)
- Copyright: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)
- License: PolyForm Noncommercial 1.0.0
- License text: `licenses/vajban/LICENSE`
- Required Notice: Copyright (c) 2026 Navid Berahmand (https://berahmand.com)

This adapted code is not relicensed under the repository's MPL-2.0 license. It retains its separate PolyForm Noncommercial 1.0.0 terms. The adapter changes the upstream implementation to use Dasturkhat's diagnostics API, conservative lexicon lookups, and opt-in spoken-register detection.

## Academy reference

The rule's orthographic classifications and examples refer to *دستور خط فارسی (ویراست جدید)*, فرهنگستان زبان و ادب فارسی، ۱۴۰۱، صفحات چاپی ۴۲، ۴۴ و ۴۶. The upstream Vajban notice states that Academy-derived data/examples may be used free of charge for noncommercial purposes with attribution. This adapter does not bundle a copied Academy dictionary; its rule source is cited in diagnostics.

The same PolyForm terms and Required Notice also apply to the selected final-heh classifications in `core/data/indefinite-ya-lexicon.js`. Those classifications are adapted from the `PRONOUNCED_HE_WORDS` set in Vajban's `packages/textlint-rule-preset-farhangestan/src/util/words.ts` at the commit above. The two Academy example classifications («خانه» and «خسته» as silent-heh, «گره» as pronounced-heh) are separately attributed to the Academy orthography reference.

The PolyForm notice above applies to the adapted Vajban code and selected classifications. The Academy reference terms are separate and do not become MPL-2.0 by inclusion in this repository.
