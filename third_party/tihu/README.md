# Tihu pronunciation data snapshot

- Upstream project: https://github.com/tihu-nlp/tihudict
- Snapshot commit: `614c2826241c9494793c6645a0917ccf9ea8fa35`
- Source file: [tihu.demo.dict](https://github.com/tihu-nlp/tihudict/blob/614c2826241c9494793c6645a0917ccf9ea8fa35/tihu.demo.dict)
- License: GNU GPL version 3 or later; see `LICENSES/GPL-3.0-or-later.txt`.

The upstream repository describes Tihu as a Persian pronouncing dictionary for speech technology. The checked-in `tihu.demo.dict` is a demo/training subset (2,264 lines), not the complete Persian lexicon. Its `tihu.phones` file identifies `h` as a fricative and the vowel symbols.

The experimental Dasturkhat data generator uses only entries whose written form ends in Persian `ه`. It groups multiple pronunciations for the same form:
- if every pronunciation ends in phoneme `h`, `finalHe=pronounced`;
- if none ends in `h`, `finalHe=silent`;
- if variants disagree, `finalHe=ambiguous` and no automatic correction is offered.

This pronunciation resource supplies phonetic evidence only. The spelling policy comes from the Academy's *Dastour-e Khat* (new edition), page 46. The Tihu subset is incomplete, so unknown words are deliberately left uncorrected.
