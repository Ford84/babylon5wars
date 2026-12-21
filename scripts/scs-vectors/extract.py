"""Rebuild the vetted vector catalogue from original single-sheet PDFs."""
import argparse
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree
import pymupdf as pdf

ROOT = Path(__file__).resolve().parent
SVG = "{http://www.w3.org/2000/svg}"


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def paths_from(page):
    # Align paint operations, not get_drawings() indices: a single drawing
    # may combine fill and stroke and may omit degenerate source paths.
    root = ElementTree.fromstring(page.get_svg_image(text_as_path=True))
    paths = [el for group in root if group.tag != SVG+"defs"
             for el in group.iter(SVG+"path")]
    log = [(op, pdf.Rect(rect)) for op, rect in page.get_bboxlog()
           if op in ("fill-path", "stroke-path")]
    check(len(paths) == len(log), "SVG paint count differs")
    result = []
    for el, (op, rect) in zip(paths, log):
        check(("stroke" in el.attrib) == (op == "stroke-path"), "Paint order differs")
        check(set(el.attrib) <= {"d", "transform", "fill", "stroke", "stroke-width",
              "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-rule"},
              "Unsupported path styling")
        el.tag = "path"
        el.tail = None
        result.append((rect, ElementTree.tostring(el, encoding="unicode"), el))
    return result


def indices(ranges):
    for pair in ranges.split():
        first, last = map(int, pair.split("-"))
        check(first <= last, "Reversed paint range")
        yield from range(first, last+1)


def extract(paths, spec):
    areas = {}
    boxes = []
    roles = {}
    for role in ("body", "cells", "armour", "power", "arc"):
        if role not in spec:
            continue
        area = pdf.Rect()
        for i in indices(spec[role]):
            rect, _, el = paths[i]
            check(i not in roles, "Paint belongs to two layers")
            roles[i] = role
            if not rect.is_empty:
                area |= rect
            if role == "cells" and "stroke" not in el.attrib:
                outline = paths[i+1][2]
                check(abs(rect.width-6.75)<0.02 and abs(rect.height-6.75)<0.02
                      and outline.get("stroke-width") == "1.5"
                      and outline.get("d") == el.get("d"), "Unexpected damage cell")
                boxes.append([round(v, 4) for v in rect])
        check(not area.is_empty, "Empty layer")
        areas[role] = [round(v, 4) for v in area]
    check(sum(r == "cells" for r in roles.values()) == 2*len(boxes), "Partial cells")
    # Keep source paint order even where a symbol has disjoint path runs.
    layers = []
    for i in sorted(roles):
        if not layers or layers[-1][0] != roles[i]:
            layers.append([roles[i], ""])
        layers[-1][1] += paths[i][1]
    return dict(sheet=spec["sheet"], kind=spec["kind"], bounds=areas,
                boxes=boxes, layers=layers)


def build(directory):
    recipes = json.loads((ROOT/"recipes.json").read_text())
    sheets = recipes["sources"]
    by_hash = {hashlib.sha256(p.read_bytes()).hexdigest(): p
               for p in directory.glob("*.pdf")}
    components = {}
    for key, meta in sheets.items():
        path = by_hash.get(meta["sha256"])
        check(path, "Missing exact original: "+meta["title"])
        with pdf.open(path) as doc:
            page = doc[meta["page"]-1]
            check(tuple(page.rect) == (0, 0, 612, 792), "Unexpected coordinates")
            paths = paths_from(page)
            for name, spec in recipes["components"].items():
                if spec["sheet"] == key:
                    components[name] = extract(paths, spec)
    check(components.keys() == recipes["components"].keys(), "Unknown sheet")
    return dict(sources=sheets, components=components)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    catalogue = build(args.directory)
    target = ROOT/"catalogue.json"
    output = json.dumps(catalogue, indent=1)+"\n"
    if args.check:
        check(output == target.read_text(), "Catalogue differs from original artwork")
    else:
        target.write_text(output)
