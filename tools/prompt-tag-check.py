#!/usr/bin/env python3
"""Check that the French and English Siri prompts document the same command tags.

The prompt is two hand-maintained copies in mods/dynamic-notch.wh.cpp. They drifted
once already: the English one documented 26 tags while the French one documented 23,
so a French user could not reach SPOTIFY_LYRIC, SPOTIFY_LIKED or SPOTIFY_PEAK at all --
the model was never told those tags exist.

    python3 tools/prompt-tag-check.py

Exit code 0 when both copies list the same tags, 1 otherwise.
"""
import re
import sys
from pathlib import Path

SOURCE = Path(__file__).resolve().parent.parent / "mods" / "dynamic-notch.wh.cpp"
START = "std::wstring sys = fr"
SPLIT = ': (L"You are Siri AI (active model:'
END = "// High-priority custom base instructions configured by the user"
TAG = re.compile(r"<<CMD:([A-Z_]+)")


def blocks(text):
    start = text.index(START)
    end = text.index(END, start)
    region = text[start:end]
    french, english = region.split(SPLIT)
    return french, english


def main():
    text = SOURCE.read_text(encoding="utf-8", errors="strict")
    french, english = blocks(text)
    fr = set(TAG.findall(french))
    en = set(TAG.findall(english))
    print(f"French tags:  {len(fr)}")
    print(f"English tags: {len(en)}")
    missing_fr = sorted(en - fr)
    missing_en = sorted(fr - en)
    if missing_fr:
        print("documented in English only, so a French user never reaches them:")
        for tag in missing_fr:
            print(f"  - {tag}")
    if missing_en:
        print("documented in French only:")
        for tag in missing_en:
            print(f"  - {tag}")
    if missing_fr or missing_en:
        return 1
    print("both copies document the same tags")
    return 0


if __name__ == "__main__":
    sys.exit(main())
