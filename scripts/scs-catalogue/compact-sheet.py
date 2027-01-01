"""Encode or decode a hull's compact SCS metadata without overwriting files."""
import argparse
import json
from pathlib import Path
import compact_scs


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("encode", "decode"))
    p.add_argument("input", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    record = json.loads(args.input.read_text(encoding="utf-8"))
    result = compact_scs.compact_record(record) if args.action == "encode" else compact_scs.expand_record(record)
    with args.output.open("x", encoding="utf-8") as out:
        json.dump(result, out, indent=2, ensure_ascii=False)
        out.write("\n")


if __name__ == "__main__":
    main()
