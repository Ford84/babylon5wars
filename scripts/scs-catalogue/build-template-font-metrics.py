"""Build the template's advance widths from the repository's pinned fonts."""
import argparse
import hashlib
import json
import pathlib

ROOT=pathlib.Path(__file__).resolve().parents[2]
FONTS={"City":"city-medium.ttf","Badloc ICG":"Badloc ICG.ttf","OCR-A BT":"OCR-a___.ttf","Omni Black":"OmniBlackRegular.ttf","Engravers Gothic BT":"EngraversGothic BT Regular.ttf"}
OUTPUT=ROOT/"assets/scs-catalogue/template-font-metrics.json"

def build():
    from fontTools.ttLib import TTFont
    data={}
    for family,name in FONTS.items():
        path=ROOT/"public/fonts"/name
        with TTFont(path) as font:
            cmap=font.getBestCmap()
            hmtx=font["hmtx"].metrics
            data[family]={"file":name,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),
                "unitsPerEm":font["head"].unitsPerEm,
                "advances":{str(code):hmtx[glyph][0] for code,glyph in cmap.items()}}
    return json.dumps(data,sort_keys=True,separators=(",",":"))+"\n"

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    data=build()
    if args.check:
        if OUTPUT.read_text()!=data: raise SystemExit("Template font metrics are stale")
    else: OUTPUT.write_text(data)

if __name__=="__main__": main()
