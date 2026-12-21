"""Rebuild the non-playable Federation SCS from its PDF and the Stage 1 register."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
from xml.etree import ElementTree as ET

import pymupdf as pdf
from extract import indices, check

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEST = ROOT / "docs/historical-scs/constellation"
NS = "{http://www.w3.org/2000/svg}"
SPEC = importlib.util.spec_from_file_location("scs_import", ROOT/"scripts/import-scs.py")
converter = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(converter)
FACES = {**converter.FONTS, "ArialBlack": "Omni Black",
         "Arial,Italic": "City Medium Italic", "OCRAExtended": "OCR-A BT"}
ITALIC = "City Medium Italic"
PRIMITIVES = {"armour-circle", "power-diamond", "damage-box"}


def registered_paints(catalogue, recipes):
    # A PDF can interleave different systems and even split a structure row.
    # Restore each library layer at its own source paint indices.
    paints = {}
    for name, spec in recipes["components"].items():
        if spec["sheet"] != "constellation" or name in PRIMITIVES:
            continue
        item = catalogue["components"][name]
        check(item["sheet"] == spec["sheet"], "Wrong component source")
        slots = sorted((i, role) for role in item["bounds"] for i in indices(spec[role]))
        paths = [(role, path) for role, xml in item["layers"]
                 for path in ET.fromstring('<g xmlns="http://www.w3.org/2000/svg">'+xml+'</g>')]
        check(len(paths) == len(slots), "Incomplete assembly "+name)
        for (i, expected), (role, path) in zip(slots, paths):
            check(role == expected and i not in paints, "Invalid layer "+name)
            paints[i] = (name, role, path)
    return paints


def assemble(page, catalogue, recipes):
    root = ET.fromstring(page.get_svg_image(text_as_path=False))
    converter.normalize_pdf_placeholders(root)
    paints = registered_paints(catalogue, recipes)
    count = 0
    cells = {}
    for parent in list(root.iter()):
        for pos, original in enumerate(list(parent)):
            if original.tag != NS+"path":
                continue
            index = count
            count += 1
            if index not in paints:
                continue  # Unchanged frames, icon key and weapon data artwork.
            name, role, element = paints.pop(index)
            check(element.tag == original.tag and element.attrib == original.attrib,
                  f"Source path {index} no longer matches {name}")
            element.set("data-scs-vector", name)
            element.set("data-layer", role)
            element.set("data-paint", str(index))
            if role == "cells":
                # Each box has separate fill and stroke operations.
                group = cells.setdefault(name, [])
                if "stroke" not in element.attrib:
                    group.append(index)
                check(group and index == group[-1]+int("stroke" in element.attrib),
                      "Unpaired box in "+name)
                element.set("data-source-cell", name+":"+str(len(group)))
            element.tail = original.tail
            parent[pos] = element
    check(not paints and count == 1405, "Missing source paths")
    for name, fills in cells.items():
        check(len(fills) == len(catalogue["components"][name]["boxes"]), name)
    check(sum(map(len, cells.values())) == 402, "Incorrect source track count")
    for text in root.iter(NS+"text"):
        family = text.get("font-family")
        face = ITALIC if family == "City" and text.get("font-style") == "italic" else FACES[family]
        text.set("font-family", face)
        text.set("font-weight", "500" if face == "City" else "400")
    return root


def build(source):
    catalogue = json.loads((HERE/"catalogue.json").read_text())
    recipes = json.loads((HERE/"recipes.json").read_text())
    meta = catalogue["sources"]["constellation"]
    data = source.read_bytes()
    check(hashlib.sha256(data).hexdigest() == meta["sha256"], "Wrong Constellation PDF")
    with pdf.open(stream=data, filetype="pdf") as doc:
        root = assemble(doc[meta["page"]-1], catalogue, recipes)
    live = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    # Use the real italic outlines, without applying a second synthetic slant.
    converter.OUTLINE_FONTS[ITALIC] = ("City MediumItalic.ttf", "CityMediumItalic")
    for text in root.iter(NS+"text"):
        if text.get("font-family") == ITALIC:
            text.attrib.pop("font-style", None)
    static, report = converter.outline_positioned_text(ET.tostring(root), ROOT/"public/fonts")
    return {"original-live.svg": live, "original-schematic.svg": static}, report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    outputs, report = build(args.source)
    for name, content in outputs.items():
        path = DEST/name
        if args.check:
            check(path.read_bytes() == content, "Stale "+name)
        else:
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(content)
    print("402 cells,", report["outlinedGlyphs"], "positioned glyphs")
