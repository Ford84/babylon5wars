"""Audit rendered damage grids and release source-preserving SCS presentations.

The render audit requires Inkscape and Pillow. Verification and release use only
Python's standard library and Node. Original ship records and SVGs stay intact.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zipfile

spec = importlib.util.spec_from_file_location("bulk", Path(__file__).with_name("migrate-bulk-sheets.py"))
bulk = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bulk)
ROOT = bulk.ROOT
STAGE5 = ROOT / "docs/scs-sheet-migration/stage-5"
STAGE7 = ROOT / "docs/scs-sheet-migration/stage-7"
AUDIT = STAGE7 / "grid-audit.json"
REGISTRY = ROOT / "shared/scs-preserved-presentations.json"
THRESHOLD = 0.8
METHOD = "five-points-per-edge-2x-v1"


def read(path):
    return json.loads(path.read_text())


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, sort_keys=True, ensure_ascii=False) + "\n")


def inputs():
    plans = {p["hullId"]: p for p in read(STAGE5 / "sheet-plans.json")["sheets"]}
    report = {p["hullId"]: p for p in read(STAGE5 / "build-report.json")["built"]}
    return plans, report


def grid_score(path, rectangles):
    """Measure ink on each cell edge at five evenly spaced points, within 1 px."""
    from PIL import Image
    with Image.open(path) as image:
        image = image.convert("L")
    if image.size != (1224, 1584):
        raise ValueError("Unexpected raster size")
    pix = image.load()
    poor, minimum = 0, 1.0
    for rect in rectangles:
        x, y, X, Y = [v * 2 for v in rect]
        if min(x, y) < 2 or X >= 1222 or Y >= 1582 or X <= x or Y <= y:
            poor += 1
            minimum = 0
            continue
        xs = [int(x + (X-x) * (0.17 + i * 0.66 / 4)) for i in range(5)]
        ys = [int(y + (Y-y) * (0.17 + i * 0.66 / 4)) for i in range(5)]
        ink = sum(any(pix[u, int(v)+d] < 150 for d in (-1,0,1))
                  for v in (y,Y) for u in xs)
        ink += sum(any(pix[int(u)+d, v] < 150 for d in (-1,0,1))
                   for u in (x,X) for v in ys)
        score = ink / 20
        minimum = min(minimum, score)
        poor += score < THRESHOLD
    return {"cells": len(rectangles), "minimum": minimum, "poor": poor}


def transformed(rectangles, transform):
    f, (a,b) = transform["scale"], transform["translate"]
    return [[x*f+a,y*f+b,X*f+a,Y*f+b] for x,y,X,Y in rectangles]


def render(source, target):
    subprocess.run(["inkscape", str(source), "--export-filename="+str(target),
                    "--export-width=1224"], check=True, stdout=subprocess.DEVNULL,
                   stderr=subprocess.DEVNULL)


def audit(cache):
    plans, report = inputs()
    ids = sorted(i for i,r in report.items() if not r["displayNotes"])
    hulls = bulk.hulls([plans[i]["hullModule"] for i in ids])
    results = {}
    with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(STAGE5 / "review-sheets.zip") as archive:
        temp = Path(temp)
        for ident,hull in zip(ids,hulls):
            plan, receipt = plans[ident], report[ident]
            source = bulk.local(plan["source"])
            if hull["id"] != ident or bulk.sha(bulk.canonical(hull)) != plan["sourceRecordSha256"]:
                raise ValueError("Source record changed: " + ident)
            if bulk.sha(source.read_bytes()) != plan["sourceSha256"]:
                raise ValueError("Source artwork changed: " + ident)
            svg = archive.read(ident+".svg")
            if bulk.sha(svg) != receipt["svgSha256"]:
                raise ValueError("Candidate changed: " + ident)
            if cache:
                src_png, dst_png = cache / "source-png" / (ident+".png"), cache / "candidate-png" / (ident+".png")
            else:
                src_png, dst_png = temp/"source.png", temp/"candidate.png"
                candidate = temp/"candidate.svg"
                candidate.write_bytes(svg)
                render(source, src_png)
                render(candidate, dst_png)
            cells = [c["rect"] for c in bulk.cells(hull)]
            original = grid_score(src_png, cells)
            migrated = grid_score(dst_png, transformed(cells,plan["transform"]))
            results[ident] = {"sourceSha256":plan["sourceSha256"],
                "sourceRecordSha256":plan["sourceRecordSha256"],"svgSha256":receipt["svgSha256"],
                "source":original,"migrated":migrated}
    return {"version":1,"method":METHOD,"threshold":THRESHOLD,"sheets":results}


def eligible(ident, evidence, receipt):
    return (not receipt["displayNotes"] and "draft" not in ident.lower()
            and evidence["source"]["cells"] > 0
            and evidence["source"]["cells"] == evidence["migrated"]["cells"]
            and evidence["source"]["poor"] == evidence["migrated"]["poor"] == 0)


def prepare():
    plans, report = inputs()
    evidence = read(AUDIT)
    if evidence["version"] != 1 or evidence["method"] != METHOD or evidence["threshold"] != THRESHOLD:
        raise ValueError("Unsupported grid audit")
    if set(evidence["sheets"]) != {i for i,r in report.items() if not r["displayNotes"]}:
        raise ValueError("Grid audit does not cover every candidate without display notes")
    ids = sorted(i for i,e in evidence["sheets"].items() if eligible(i,e,report[i]))
    hulls = bulk.hulls([plans[i]["hullModule"] for i in ids])
    registry = {"version":1,"sheets":{}}
    assets = {}
    with zipfile.ZipFile(STAGE5/"review-sheets.zip") as archive:
        for ident,hull in zip(ids,hulls):
            if not re.fullmatch(r"[a-z0-9][a-z0-9-]*",ident):
                raise ValueError("Invalid hull ID")
            plan, receipt, e = plans[ident], report[ident], evidence["sheets"][ident]
            if hull["id"] != ident or bulk.sha(bulk.canonical(hull)) != plan["sourceRecordSha256"]:
                raise ValueError("Source record changed: "+ident)
            if (e["sourceRecordSha256"] != plan["sourceRecordSha256"]
                or e["sourceSha256"] != plan["sourceSha256"]
                or e["svgSha256"] != receipt["svgSha256"]
                or bulk.sha(bulk.local(plan["source"]).read_bytes()) != plan["sourceSha256"]):
                raise ValueError("Audit evidence changed: "+ident)
            data = archive.read(ident+".svg")
            if bulk.sha(data) != receipt["svgSha256"]:
                raise ValueError("Candidate changed: "+ident)
            root = ET.fromstring(data)
            bulk.check_vectors(root)
            if root.get("viewBox") != "0 0 612 792":
                raise ValueError("Unexpected page: "+ident)
            # Keep the same restrictions as the inline SCS viewer.
            allowed = {"svg","symbol","g","path","text","tspan","defs","use",
                       "clipPath","mask","rect","line","polygon","polyline","circle",
                       "ellipse","title"}
            def validate(node):
                if node.tag == bulk.S+"metadata":
                    return
                if not node.tag.startswith(bulk.S) or node.tag.split("}")[-1] not in allowed:
                    raise ValueError("Unsupported viewer element: "+ident)
                for key,value in node.attrib.items():
                    name = key.split("}")[-1]
                    if (name.lower().startswith("on") or name == "style"
                        or (name == "href" and not re.fullmatch(r"#[-\w.]+",value))
                        or (re.search(r"url\s*\(",value,re.I) and not re.fullmatch(r"url\(#[-\w.]+\)",value))):
                        raise ValueError("Unsupported viewer attribute: "+ident)
                for child in node:
                    validate(child)
            validate(root)
            sheet = "/images/scs-migrated/"+ident+".svg"
            registry["sheets"][ident] = {"original":hull["scsImage"],"sheet":sheet,
                "transform":plan["transform"],"dataRevision":hull["dataRevision"],
                "sourceRecordSha256":plan["sourceRecordSha256"],"svgSha256":receipt["svgSha256"],
                "reviewBasis":METHOD}
            assets[ROOT/"public"/sheet.lstrip("/")] = data
    return registry, assets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command",required=True)
    sub.add_parser("audit")
    sub.add_parser("verify")
    sub.add_parser("apply")
    args = parser.parse_args()
    if args.command == "audit":
        result = audit(None)
        write(AUDIT,result)
        print("Audited",len(result["sheets"]),"sheets")
        return
    registry, assets = prepare()
    if args.command == "apply":
        # Refuse to overwrite unrelated or manually changed assets.
        for path,data in assets.items():
            if path.exists() and path.read_bytes() != data:
                raise ValueError("Existing asset differs: "+str(path))
        for path,data in assets.items():
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(data)
        write(REGISTRY,registry)
    else:
        if read(REGISTRY) != registry:
            raise ValueError("Presentation registry differs from release evidence")
        for path,data in assets.items():
            if not path.exists() or path.read_bytes() != data:
                raise ValueError("Release asset differs: "+str(path))
    print("Verified" if args.command=="verify" else "Released",len(assets),"presentations")


if __name__ == "__main__":
    main()
