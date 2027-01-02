"""Preserve the reviewed PR 438 drawing in the standard ship template.

The index action uses Inkscape to measure the original cells. Build and verify
use the pinned index and the current registered hull, without changing combat
data. Run from the repository root.
"""
import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import xml.etree.ElementTree as ET

import compose

ROOT = Path(__file__).resolve().parents[2]
S = "{http://www.w3.org/2000/svg}"
SOURCE = ROOT / "docs/historical-scs/constellation/confederation-master-stage10-3g-expanded.svg"
INDEX = ROOT / "docs/historical-scs/constellation/confederation-migration-index.json"
OUTPUT = ROOT / "public/images/confederation-constellation-v2-schematic.svg"
HULL_MODULE = "./shared/ships/confederation/confederation-constellation-v1-2e-st.mjs"
SOURCE_SHA = "dede9be9a731642f484b2e8f98de1e948696ec0153823c0920a570a3fda2bba8"
SCALE = 545 / 638
TRANSLATE = [105 + (395 - 416 * SCALE) / 2 - 108 * SCALE, 235 - 150 * SCALE]
TRANSFORM = {"scale": SCALE, "translate": TRANSLATE}
ET.register_namespace("", S[1:-1])
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def record_digest(record):
    return digest(json.dumps(record, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode())


def hull():
    js = f'import h from "{HULL_MODULE}"; console.log(JSON.stringify(h))'
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))


def source():
    data = SOURCE.read_bytes()
    if digest(data) != SOURCE_SHA:
        raise ValueError("Reviewed source has changed")
    return ET.fromstring(data)


def catalogue_id(system):
    kind, sid = system["kind"], system["id"]
    if kind == "structure":
        return sid.replace("_", "-")
    if kind == "weapon":
        if sid.startswith("phaser_"):
            return "phaser-mount"
        if "interceptor" in sid:
            return "interceptor-mount"
        if sid.startswith("photon_"):
            return "photon-torpedo-mount"
        raise ValueError("Unknown weapon system " + sid)
    return {
        "engine": "impulse-engine", "sensor": "sensors",
        "command": "command-control", "hangar": "hangar",
        "jump-engine": "jump-engine", "tractor": "tractor",
        "thruster": "thruster", "warp-engine": "warp-engine",
        "regenerative-generator": "shield-generator",
        "regenerative-projector": "regenerator",
        "shield": "custom-hybrid-em-gravitic-shield", "reactor": "reactor",
    }[kind]


def make_index():
    root, record = source(), hull()
    cells = {}
    for n in root.iter():
        ident = n.get("data-variant-cell")
        if ident:
            if ident in cells:
                raise ValueError("Duplicate source cell " + ident)
            cells[ident] = n
    expected = {b["id"] for s in record["scs"]["systems"] for b in s["damageBoxes"]}
    if set(cells) != expected or len(expected) != 725:
        raise ValueError("Source and registered cell IDs differ")
    # Temporary IDs allow Inkscape to measure paths through all inherited
    # transforms. Its visual bounds include the 0.75 stroke on new rectangles.
    query_ids = {}
    for i, (ident, n) in enumerate(cells.items()):
        qid = n.get("id") or f"migration-query-{i}"
        n.set("id", qid)
        query_ids[qid] = ident
    with tempfile.TemporaryDirectory() as tmp:
        svg = Path(tmp) / "query.svg"
        ET.ElementTree(root).write(svg, encoding="utf-8", xml_declaration=True)
        result = subprocess.check_output(["inkscape", str(svg), "--query-all"], text=True)
    positions = {}
    for line in result.splitlines():
        parts = line.split(",")
        if len(parts) != 5 or parts[0] not in query_ids:
            continue
        x, y, w, h = map(float, parts[1:])
        if not (6.7 <= w <= 7.6 and 6.7 <= h <= 7.6):
            raise ValueError("Unexpected cell dimensions " + parts[0])
        positions[query_ids[parts[0]]] = [round(x + w / 2 - 3.375, 3), round(y + h / 2 - 3.375, 3)]
    if set(positions) != expected:
        raise ValueError("Missing measured cells")
    entries = compose.catalogue()
    systems = []
    for system in record["scs"]["systems"]:
        cid = catalogue_id(system)
        if entries.get(cid, {}).get("kind") != "ship-component":
            raise ValueError("Unresolved catalogue component " + cid)
        systems.append({"id": system["id"], "catalogueId": cid, "armour": system["armour"],
                        "cells": [{"id": b["id"], "xy": positions[b["id"]]} for b in system["damageBoxes"]]})
    if len(systems) != 49:
        raise ValueError("Unexpected system count")
    return {"version": 1, "hullId": record["id"], "sourceSha256": SOURCE_SHA,
            "recordSha256": record_digest(record), "transform": TRANSFORM, "systems": systems}


def check_index(index, record):
    if (index["sourceSha256"] != SOURCE_SHA or index["hullId"] != record["id"]
            or index["transform"] != TRANSFORM or index["recordSha256"] != record_digest(record)):
        raise ValueError("Migration index does not match source or transform")
    expected = {s["id"]: s for s in record["scs"]["systems"]}
    entries = compose.catalogue()
    if {s["id"] for s in index["systems"]} != set(expected) or len(index["systems"]) != 49:
        raise ValueError("System index differs")
    for s in index["systems"]:
        original = expected[s["id"]]
        if (s["armour"] != original["armour"] or s["catalogueId"] != catalogue_id(original)
                or entries.get(s["catalogueId"], {}).get("kind") != "ship-component"
                or [b["id"] for b in s["cells"]] != [b["id"] for b in original["damageBoxes"]]):
            raise ValueError("System index differs: " + s["id"])


def sheet_shell(record, index):
    snapshot = copy.deepcopy(record)
    # These are printed ratios in the Confederation source specification.
    # Preserve the registered movement tables and hit charts in the game.
    for key in ("turnCost", "turnDelay"):
        snapshot.pop(key, None)
    snapshot["turnCostRatio"] = {"numerator": 1, "denominator": 4}
    snapshot["turnDelayRatio"] = {"numerator": 1, "denominator": 2}
    snapshot["hitCharts"] = {**record["hitCharts"], "port": [[1, 20, "not_recorded"]],
                             "starboard": [[1, 20, "not_recorded"]]}
    labels = {
        "hybrid": "EM/Gravitic Shield", "projector": "Regenerator",
        "photon": "Photon Torpedo", "phaser": "Mk XVIII Phaser",
        "interceptor": "Mk VIII Interceptor", "heavy_interceptor": "Mk XII Interceptor",
        "forward_structure": "Forward Structure", "primary_structure": "Primary Structure",
        "aft_structure": "Aft Structure", "primary": "Primary Hit", "aft_thrusters": "Aft Thruster",
        "warp_nacelles": "Warp Engine", "tractor": "Tractor", "shield_generator": "Shield Generator",
        "sensors": "Sensors", "jump_drive": "Jump Engine", "engine": "Engine", "reactor": "Reactor",
        "command": "C&C", "hangar": "Hangar", "not_recorded": "Not recorded",
    }
    plan = {
        "template": "standard-ship",
        "shipData": {"record": snapshot, "movementBasis": "ratios", "fieldOverrides": {
            "shipName": "Confederation Constellation", "shipClass": "HCV",
            "forwardAftDefense": "12 (8) [4]", "starboardPortDefense": "19 (15) [11]",
            "versionLabel": "Confederation v1",
        }},
        "inventoryLayout": {"componentMap": {s["id"]: s["catalogueId"] for s in index["systems"]},
                            "hitLabels": labels},
        "placements": [{"id": key, "region": "weaponCards"} for key in (
            "confederation-mk-xviii-phaser", "confederation-mk-viii-interceptor",
            "confederation-mk-xii-interceptor", "confederation-photon-torpedo")],
        "fitText": True,
    }
    root = compose.compose(plan)
    compose.validate_template_sheet(root)
    for parent in root.iter():
        for child in list(parent):
            if child.get("id") == "scscan1580":
                parent.remove(child)
    key = next(n for n in root.iter() if n.get("data-generated-component-key"))
    first = next(n for n in key.iter() if n.tag == S + "text")
    ET.SubElement(root, S + "text", {"x": "18", "y": str(float(first.get("y")) - 12),
                  "font-family": "Omni Black", "font-size": "8", "fill": "#231f20"}).text = "COMPONENT KEY"
    notes = ET.SubElement(root, S + "g", {"data-confederation-notes": "1"})
    ET.SubElement(notes, S + "rect", {"x": "214", "y": "162", "width": "281", "height": "65",
                                      "fill": "none", "stroke": "#231f20", "stroke-width": ".75"})
    for y, value, family, size in (
        (173, "SPECIAL SYSTEMS", "Omni Black", 8),
        (184, "Gravitic Drive, Impulse Drive, Warp Drive", "City", 7.5),
        (195, "Regenerative Shields 36 · Regeneration 4 · Absorption 10", "City", 7.5),
        (206, "EM/Gravitic Shields · Interceptor Web 4 · Warp Delay 5", "City", 7.5),
        (217, "Hangar 0 Fighters / 0 Shuttles · Launch Rate 6", "City", 7.5),
    ):
        ET.SubElement(notes, S + "text", {"x": "220", "y": str(y), "font-family": family,
                      "font-size": str(size), "fill": "#231f20"}).text = value
    return root


def drawing():
    original = source()
    pairs = {(n.get("data-scs-vector"), n.get("data-source-cell")) for n in original.iter()
             if n.get("data-variant-cell") and n.get("data-source-cell")}

    def prune(node):
        if any("retired" in k for k in node.attrib):
            return None
        if node.tag == S + "defs":
            return copy.deepcopy(node)
        if (node.get("data-shield-pair") is not None or node.get("data-variant-system") == "jump_aft_centre"
                or any(node.get(k) is not None for k in (
                    "data-stage10f-armour", "data-stage10e-corrected-arc",
                    "data-stage10g-heading", "data-shield-capacity"))):
            return copy.deepcopy(node)
        companion = (node.get("data-layer") == "cells" and
                     (node.get("data-scs-vector"), node.get("data-source-cell")) in pairs)
        vector = (node.get("data-scs-vector") is not None and
                  node.get("data-layer") in ("body", "arc", "armour", "power"))
        if node.get("data-variant-cell") is not None or companion or vector:
            return copy.deepcopy(node)
        children = [p for child in node if (p := prune(child)) is not None]
        if not children:
            return None
        result = ET.Element(node.tag, dict(node.attrib))
        result.extend(children)
        return result

    diagram = prune(original)
    for n in diagram.iter():
        if n.tag == S + "text" and n.get("font-family", "").startswith("Arial"):
            n.set("font-family", "City")
    diagram.set("viewBox", "108 150 416 638")
    for key, value in {"x": 108 * SCALE + TRANSLATE[0], "y": 235,
                       "width": 416 * SCALE, "height": 545}.items():
        diagram.set(key, str(value))
    diagram.set("preserveAspectRatio", "xMinYMin meet")
    for y, title in ((338, "FORWARD"), (405, "PRIMARY"), (485, "AFT")):
        ET.SubElement(diagram, S + "text", {"x": "313", "y": str(y), "font-family": "Omni Black",
                      "font-size": "8", "text-anchor": "middle", "fill": "#231f20"}).text = title
    # The reviewed source retains the circles and diamonds for these values
    # as vectors. Their original unindexed glyphs are outside the selected
    # component artwork, so render the registered values at their centres.
    for sid, x, y, field, size in (
        ("regen_generator", 433.666, 379.6, "armour", 9),
        ("sensors", 205.65, 399.2, "powerRequired", 8),
        ("regen_generator", 434.15, 397.5, "powerRequired", 7),
    ):
        system = next(s for s in hull()["scs"]["systems"] if s["id"] == sid)
        ET.SubElement(diagram, S + "text", {"x": str(x), "y": str(y),
                      "font-family": "Engravers Gothic BT", "font-size": str(size),
                      "text-anchor": "middle", "fill": "#231f20",
                      "data-confederation-value": sid + ":" + field}).text = str(system[field])
    portrait = next(n for n in original.iter() if n.get("data-constellation-portrait"))
    return diagram, copy.deepcopy(portrait)


def build(index, record):
    check_index(index, record)
    root = sheet_shell(record, index)
    diagram, portrait = drawing()
    root.insert(0, diagram)
    root.insert(0, portrait)
    validate(root, index)
    return root


def validate(root, index):
    compose.validate_template_sheet(root)
    cells = [n.get("data-variant-cell") for n in root.iter() if n.get("data-variant-cell")]
    expected = [b["id"] for s in index["systems"] for b in s["cells"]]
    if len(cells) != 725 or set(cells) != set(expected):
        raise ValueError("Migrated cells differ")
    arcs = [n.get("data-stage10e-corrected-arc") for n in root.iter() if n.get("data-stage10e-corrected-arc")]
    record = hull()
    if len(arcs) != 24 or set(arcs) != {m["id"] for m in record["weaponMounts"]}:
        raise ValueError("Mount annotations differ")
    mounts = {m["id"]: m["arc"] for m in record["weaponMounts"]}
    for node in root.iter():
        ident = node.get("data-stage10e-corrected-arc")
        if ident:
            arc = mounts[ident]
            actual = [int(node.get("data-arc-" + k)) for k in ("start", "end", "degrees")]
            if actual != [arc["start"], arc["end"], arc["coverageDegrees"]]:
                raise ValueError("Mount arc differs: " + ident)
    ids = [n.get("id") for n in root.iter() if n.get("id")]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate SVG IDs")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("index", "verify-index", "build", "verify"))
    action = parser.parse_args().action
    if action == "index":
        INDEX.write_text(json.dumps(make_index(), indent=2, ensure_ascii=False) + "\n")
        return
    index = json.loads(INDEX.read_text())
    if action == "verify-index":
        measured = make_index()
        # Inkscape versions can round query bounds differently. Compare the
        # measurements within a small fraction of one SVG unit.
        def without_positions(value):
            result = copy.deepcopy(value)
            for system in result["systems"]:
                for cell in system["cells"]:
                    del cell["xy"]
            return result
        positions_match = all(
            abs(a - b) <= 0.02
            for old, new in zip(index["systems"], measured["systems"])
            for old_cell, new_cell in zip(old["cells"], new["cells"])
            for a, b in zip(old_cell["xy"], new_cell["xy"])
        )
        if without_positions(index) != without_positions(measured) or not positions_match:
            raise SystemExit("Source measurement differs from the committed index")
        print("verify-index: 49 systems and 725 source cells")
        return
    root = build(index, hull())
    data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    if action == "build":
        OUTPUT.write_bytes(data)
    elif OUTPUT.read_bytes() != data:
        raise SystemExit("Generated sheet differs from the committed sheet")
    print(f"{action}: 49 systems, 725 damage cells, 24 mounts")


if __name__ == "__main__":
    main()
