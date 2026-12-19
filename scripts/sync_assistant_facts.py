#!/usr/bin/env python3
"""Regenerate the offline browser fact block from the public JSON corpus."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FACTS = ROOT / "public" / "assistant-facts.json"
BROWSER = ROOT / "public" / "data.js"
BEGIN = "  // BEGIN GENERATED PORTFOLIO FACTS"
END = "  // END GENERATED PORTFOLIO FACTS"

def generate():
    docs = json.loads(FACTS.read_text(encoding="utf-8"))
    data = json.dumps(docs, ensure_ascii=False, indent=2)
    return BEGIN + "\n  const documents = " + data.replace("\n", "\n  ") + ";\n" + END

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if the browser corpus is stale")
    args = parser.parse_args()
    text = BROWSER.read_text(encoding="utf-8")
    if text.count(BEGIN) != 1 or text.count(END) != 1:
        raise SystemExit("Missing or duplicated generated facts markers")
    start = text.index(BEGIN)
    end = text.index(END, start) + len(END)
    updated = text[:start] + generate() + text[end:]
    if args.check:
        if text != updated:
            raise SystemExit("Browser facts are stale. Run python scripts/sync_assistant_facts.py")
    else:
        BROWSER.write_text(updated, encoding="utf-8")

if __name__ == "__main__":
    main()
