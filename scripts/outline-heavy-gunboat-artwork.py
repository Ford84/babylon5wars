"""Recreate the reviewed static fallback from the source-positioned live SVG."""
import argparse
import hashlib
import importlib.util
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
SOURCE_SHA = "2d1d8a197c02ea6f4c2b9bccbbcb0a75d09b7c5809a9f6ea064185b651abe559"
LIVE_SHA = "92dd7c0fcdeb6c553a0e57aeef75cf26fd4e35a39d934a8e572757764f8f5ccf"
STATIC_SHA = "61680271df07c425b2d337db724295c0636042cad0e0e8420b853c226fd28170"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("live", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if digest(args.source.read_bytes()) != SOURCE_SHA:
        raise ValueError("Original SCS digest differs")
    live = args.live.read_bytes()
    if digest(live) != LIVE_SHA:
        raise ValueError("Positioned live artwork digest differs")
    spec = importlib.util.spec_from_file_location("scs", ROOT / "scripts/import-scs.py")
    converter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(converter)
    converter.OUTLINE_FONTS["City Medium Italic"] = ("City MediumItalic.ttf", "CityMediumItalic")
    tree = ET.fromstring(live)
    for text in tree.iter("{http://www.w3.org/2000/svg}text"):
        if text.get("font-family") == "City Medium Italic":
            if text.get("font-style") != "italic":
                raise ValueError("Unexpected italic source style")
            text.attrib.pop("font-style")
    outlined, _ = converter.outline_positioned_text(ET.tostring(tree), ROOT / "public/fonts")
    if digest(outlined) != STATIC_SHA:
        raise ValueError("Outlined artwork differs from reviewed fallback")
    with args.output.open("xb") as output:
        output.write(outlined)


if __name__ == "__main__":
    main()
