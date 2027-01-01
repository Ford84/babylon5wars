"""Build and verify a template sheet while retaining the original diagram vectors."""
import argparse
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
S = "{http://www.w3.org/2000/svg}"


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def canonical(value):
    def normal(v):
        if isinstance(v, dict): return {k: normal(n) for k, n in v.items()}
        if isinstance(v, list): return [normal(n) for n in v]
        if type(v) is float:
            v = round(v, 6)
            return int(v) if v.is_integer() else v
        return v
    return json.dumps(normal(value), sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def local_path(value):
    p = (ROOT / value).resolve()
    if not p.is_relative_to(ROOT): raise ValueError("Path outside repository")
    return p


def read_hull(path):
    script = """import {pathToFileURL} from 'node:url';
const h=await import(pathToFileURL(process.argv[1]).href); console.log(JSON.stringify(h.default));"""
    result = subprocess.run(["node", "--input-type=module", "-e", script, str(local_path(path))],
                            cwd=ROOT, text=True, capture_output=True)
    if result.returncode: raise ValueError(result.stderr)
    return module("compact", "compact_scs.py").expand_record(json.loads(result.stdout))


def rect(r):
    if not isinstance(r, list) or len(r) != 4 or any(type(n) not in (int, float) for n in r) or min(r[2:]) <= 0:
        raise ValueError("Invalid source rectangle")
    return r


def inside(a, b):
    x,y,w,h = a
    X,Y,W,H = b
    return X >= x-1e-6 and Y >= y-1e-6 and X+W <= x+w+1e-6 and Y+H <= y+h+1e-6


def overlap(a,b):
    x,y,w,h = a
    X,Y,W,H = b
    return x < X+W-1e-6 and X < x+w-1e-6 and y < Y+H-1e-6 and Y < y+h-1e-6


def transform_rect(r, transform, inverse=False):
    scale = transform["scale"]
    x,y = transform["translate"]
    if type(scale) not in (int,float) or scale <= 0: raise ValueError("Invalid scale")
    a,b,c,d = r
    return [round((v-offset)/scale if inverse else v*scale+offset, 6)
            for v,offset in zip((a,b,c,d),(x,y,x,y))]


def all_cells(hull):
    for system in hull["scs"]["systems"]:
        yield from system["damageBoxes"]
    def walk(v):
        if isinstance(v, dict):
            if "rect" in v: yield v
            else:
                for x in v.values(): yield from walk(x)
        elif isinstance(v, list):
            for x in v: yield from walk(x)
    yield from walk(hull.get("smallCraftDamageTracks", {}))


def migrated_hull(hull, plan):
    result = copy.deepcopy(hull)
    for cell in all_cells(result):
        cell["rect"] = transform_rect(cell["rect"], plan["transform"])
    result["scsImage"] = plan["sheet"]
    return result


def source_record(hull, plan):
    result = copy.deepcopy(hull)
    for cell in all_cells(result):
        cell["rect"] = transform_rect(cell["rect"], plan["transform"], inverse=True)
    result["scsImage"] = plan["originalScsImage"]
    return result


def check_inputs(plan, hull, composer):
    if hull["id"] != plan["hullId"]: raise ValueError("Hull identity differs")
    if hull.get("scsImage") != plan["sheet"]:
        raise ValueError("Registered sheet differs")
    cards = [composer.catalogue().get(i, {}) for i in plan["cards"]]
    expected = {m["weaponId"] for m in hull.get("weaponMounts", [])}
    if (any(c.get("kind") != "weapon-card" or c.get("source") != plan["source"] for c in cards)
            or len(cards) != len(expected) or {c.get("weaponId") for c in cards} != expected):
        raise ValueError("Source weapon cards differ from the hull mounts")
    source = local_path(plan["source"])
    if sha(source.read_bytes()) != plan["sourceSha256"]: raise ValueError("Source digest differs")
    if sha(canonical(source_record(hull, plan))) != plan["sourceRecordSha256"]:
        raise ValueError("Original hull record differs")
    bounds = rect(plan["sourceBounds"])
    exclusions = [rect(r) for r in plan["exclude"]]
    if any(not inside(bounds, r) for r in exclusions) or any(
            overlap(a,b) for i,a in enumerate(exclusions) for b in exclusions[i+1:]):
        raise ValueError("Invalid or overlapping source exclusions")
    for cell in all_cells(source_record(hull, plan)):
        x,y,X,Y = cell["rect"]
        box = [x,y,X-x,Y-y]
        if not inside(bounds, box) or any(overlap(box,e) for e in exclusions):
            raise ValueError("Source damage cell would be clipped: " + cell["id"])
    return source


def diagram(plan, source, composer):
    root = composer.parse_svg(source)
    if "elementRanges" in plan:
        # Source indices refer to the pinned SVG's single layer, in paint order.
        if len(root) != 1 or root[0].tag != S+"g":
            raise ValueError("Expected one source layer")
        layer = root[0]
        ranges = plan["elementRanges"]
        indices = []
        for start,end in ranges:
            if type(start) is not int or type(end) is not int or start < 0 or end < start or end >= len(layer):
                raise ValueError("Invalid source element range")
            indices.extend(range(start,end+1))
        if not indices or indices != sorted(set(indices)):
            raise ValueError("Duplicate or unordered source elements")
        children = list(layer)
        layer[:] = [children[i] for i in indices]
    # Preserve every original path and its inherited transforms. The source is
    # clipped in its own coordinate system before the uniform sheet transform.
    for node in root.iter():
        if node.get("id"): node.set("id", "migration-source-" + node.get("id"))
        for key,value in list(node.attrib.items()):
            if key.split("}")[-1] == "href" and value.startswith("#"):
                node.set(key, "#migration-source-" + value[1:])
            elif "url(#" in value:
                node.set(key, value.replace("url(#", "url(#migration-source-"))
    outer = ET.Element(S+"g", {"data-preserved-diagram":"1",
        "transform":f"translate({plan['transform']['translate'][0]} {plan['transform']['translate'][1]}) scale({plan['transform']['scale']})"})
    defs = ET.SubElement(outer, S+"defs")
    clip = ET.SubElement(defs, S+"clipPath", {"id":"migration-diagram-clip", "clipPathUnits":"userSpaceOnUse"})
    def path(r):
        x,y,w,h = r
        return f"M{x} {y}h{w}v{h}h{-w}Z"
    ET.SubElement(clip, S+"path", {"d":" ".join(path(r) for r in [plan["sourceBounds"], *plan["exclude"]]),
                                   "clip-rule":"evenodd", "fill-rule":"evenodd"})
    group = ET.SubElement(outer, S+"g", {"clip-path":"url(#migration-diagram-clip)"})
    group.append(root)
    return outer


def shell_sheet(plan, hull, composer):
    composition = {"template":plan["template"], "shipData":{"record":hull},
                   "placements":[{"id":i,"region":"weaponCards"} for i in plan["cards"]]}
    root = composer.compose(composition)
    for node in root:
        if node.tag == S+"metadata" and node.text:
            try: node.text = canonical(json.loads(node.text)).decode()
            except (ValueError, TypeError): pass
    if plan.get("credit"):
        credit = ET.SubElement(root, S+"text", {"x":"597","y":"786","text-anchor":"end",
                               "font-family":"City","font-size":"5.5","fill":"#231f20",
                               "data-source-credit":"1"})
        credit.text = plan["credit"]
    return root


def build(plan, hull, composer):
    source = check_inputs(plan, hull, composer)
    root = shell_sheet(plan, hull, composer)
    root.insert(0, diagram(plan, source, composer))
    meta = ET.SubElement(root, S+"metadata", {"data-preserved-migration":"1"})
    meta.text = canonical({"plan":plan,"targetRecordSha256":sha(canonical(hull))}).decode()
    validate(root, plan, hull, composer)
    return root


def canonical_svg(root):
    root = copy.deepcopy(root)
    # Generated metadata may contain dictionaries assembled in a different order.
    for node in root.iter(S+"metadata"):
        if node.text:
            try: node.text = canonical(json.loads(node.text)).decode()
            except (ValueError, TypeError): pass
    return ET.canonicalize(ET.tostring(root, encoding="unicode"))


def validate(root, plan, hull, composer):
    source = check_inputs(plan, hull, composer)
    diagrams = [n for n in root if n.get("data-preserved-diagram") == "1"]
    metadata = [n for n in root if n.get("data-preserved-migration") == "1"]
    if len(diagrams) != 1 or len(metadata) != 1: raise ValueError("Missing migration markers")
    if ET.tostring(diagrams[0]) != ET.tostring(diagram(plan, source, composer)):
        raise ValueError("Preserved source vectors differ")
    if json.loads(metadata[0].text or "") != {"plan":plan,"targetRecordSha256":sha(canonical(hull))}:
        raise ValueError("Migration metadata differs")
    shell = copy.deepcopy(root)
    for n in list(shell):
        if n.get("data-preserved-diagram") or n.get("data-preserved-migration"): shell.remove(n)
    composer.validate_template_sheet(shell)
    if canonical_svg(shell) != canonical_svg(shell_sheet(plan, hull, composer)):
        raise ValueError("Template content differs from the hull record")
    return {"valid":True,"systems":len(hull["scs"]["systems"]),
            "damageCells":sum(len(s["damageBoxes"]) for s in hull["scs"]["systems"]),
            "allTrackedCells":sum(1 for _ in all_cells(hull)),
            "mounts":len(hull.get("weaponMounts",[]))}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("build","validate"))
    p.add_argument("plan", type=Path)
    p.add_argument("svg", type=Path)
    args = p.parse_args()
    plan = json.loads(args.plan.read_text())
    composer = module("composer", "compose.py")
    hull = migrated_hull(read_hull(plan["hullModule"]), plan)
    if args.action == "build":
        composer.write_new(args.svg, build(plan, hull, composer))
    else:
        print(json.dumps(validate(composer.parse_svg(args.svg), plan, hull, composer), indent=2))


if __name__ == "__main__": main()
