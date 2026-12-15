#!/usr/bin/env python3
"""Prepare an unlabelled ezafe-candidate pool from Tatoeba's detailed export.

Input: Tatoeba sentences_detailed.tsv (tab-separated):
  sentence_id, language_code, text, contributor, date_added, date_modified

The script does not infer ezafe labels and does not run the model. Every
candidate is emitted with label=null and adjudication="pending".
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

PERSIAN_LETTERS = r"آاأإءئؤبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی"
TOKEN_RE = re.compile(rf"[{PERSIAN_LETTERS}]+(?:‌[{PERSIAN_LETTERS}]+)*")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path, help="Tatoeba sentences_detailed.tsv")
    parser.add_argument("--output", type=Path, help="JSONL output (default: stdout)")
    parser.add_argument("--language", action="append", dest="languages",
                        help="3-letter language code; repeatable (default: pes and fas)")
    parser.add_argument("--limit", type=int, default=0,
                        help="maximum number of candidate rows; 0 means no limit")
    args = parser.parse_args()

    languages = set(args.languages or ["pes", "fas"])
    out = args.output.open("w", encoding="utf-8") if args.output else sys.stdout
    count = 0
    seen = set()
    try:
        with args.input.open(encoding="utf-8", newline="") as source:
            for line_number, line in enumerate(source, 1):
                fields = line.rstrip("\n\r").split("\t")
                if len(fields) < 6:
                    continue
                sentence_id, lang, sentence, contributor, date_added, date_modified = fields[:6]
                if lang not in languages or not sentence.strip():
                    continue

                for match in TOKEN_RE.finditer(sentence):
                    word = match.group(0)
                    if not word.endswith("ه"):
                        continue
                    key = (sentence_id, match.start(), match.end())
                    if key in seen:
                        continue
                    seen.add(key)
                    context = (sentence[:match.start()] + "[" + word + "]" +
                               sentence[match.end():])
                    row = {
                        "id": f"tat-{sentence_id}-{match.start()}",
                        "context": context,
                        "label": None,
                        "genre": "general",
                        "source_id": f"tatoeba-{sentence_id}",
                        "source_ref": f"https://tatoeba.org/sentences/show/{sentence_id}",
                        "source_contributor": contributor,
                        "date_added": date_added,
                        "date_modified": date_modified,
                        "license": "CC BY 2.0 FR",
                        "annotator": None,
                        "adjudication": "pending",
                        "notes": "Candidate generated mechanically; ezafe label not assigned."
                    }
                    out.write(json.dumps(row, ensure_ascii=False) + "\n")
                    count += 1
                    if args.limit and count >= args.limit:
                        print(f"Prepared {count} candidates.", file=sys.stderr)
                        return 0
    finally:
        if args.output:
            out.close()

    print(f"Prepared {count} candidates from Tatoeba export.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
