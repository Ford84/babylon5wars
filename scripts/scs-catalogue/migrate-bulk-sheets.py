"""Plan and build source-preserving standard-sheet candidates for registered hulls.

Planning requires Inkscape for source element bounds. Building uses pinned plans
and the existing template composer. Candidates require visual review before use.
"""
import argparse
import copy
from fractions import Fraction
from concurrent.futures import ProcessPoolExecutor
import hashlib
import gzip
from functools import lru_cache
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

import compact_scs as compact

ROOT = Path(__file__).resolve().parents[2]
S = "{http://www.w3.org/2000/svg}"
PLAN = ROOT / "docs/scs-sheet-migration/stage-5/sheet-plans.json"
ET.register_namespace("", S[1:-1])
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


@lru_cache(maxsize=None)
def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def sha(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    def normalize(v):
        if isinstance(v, dict): return {k: normalize(n) for k, n in v.items()}
        if isinstance(v, list): return [normalize(n) for n in v]
        if type(v) is float and v.is_integer(): return int(v)
        return v
    return json.dumps(normalize(value), sort_keys=True, separators=(",", ":"),
                      ensure_ascii=False, allow_nan=False).encode()


def local(path):
    p = (ROOT / path).resolve()
    if not p.is_relative_to(ROOT): raise ValueError("Path outside repository")
    return p


def hulls(paths):
    code = """import {pathToFileURL} from 'node:url';
let raw='';for await(const chunk of process.stdin)raw+=chunk;
let result=[];for(const p of JSON.parse(raw))result.push((await import(pathToFileURL(p).href)).default);
process.stdout.write(JSON.stringify(result));"""
    p = subprocess.run(["node", "--input-type=module", "-e", code],
                       input=json.dumps([str(local(x)) for x in paths]), cwd=ROOT,
                       text=True, capture_output=True, check=True)
    return [compact.expand_record(h) for h in json.loads(p.stdout)]


def source_tree(data):
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("Unsupported source XML")
    root = ET.fromstring(data)
    if root.tag != S + "svg": raise ValueError("Expected SVG")
    # Match the catalogue's source-artwork ID assignment exactly.
    tags={S+t for t in ("path","rect","text","line","polygon","use","circle","ellipse","g")}
    used={n.get("id") for n in root.iter()}
    serial=0
    for n in root.iter():
        if n.tag in tags and not n.get("id"):
            while "scscan"+str(serial) in used: serial+=1
            n.set("id","scscan"+str(serial)); serial+=1
    leaves = []
    def walk(n):
        tag = n.tag.split("}")[-1]
        if tag in ("defs", "metadata", "namedview", "clipPath", "style"): return
        if tag in ("svg", "g", "a", "switch"):
            for child in n: walk(child)
        else:
            if not n.get("id"): n.set("id", "stage5-node-" + str(len(leaves)))
            leaves.append(n)
    walk(root)
    return root, leaves


def cells(hull):
    result = [c for s in hull["scs"]["systems"] for c in s["damageBoxes"]]
    def walk(v):
        if isinstance(v, dict):
            if "rect" in v: result.append(v)
            else:
                for child in v.values(): walk(child)
        elif isinstance(v, list):
            for child in v: walk(child)
    walk(hull.get("smallCraftDamageTracks", {}))
    return result


def intersects(box, rect, padding):
    x,y,w,h = box
    a,b,A,B = rect
    return x < A+padding and a-padding < x+w and y < B+padding and b-padding < y+h


def ranges(indices):
    out = []
    for i in indices:
        if out and i == out[-1][1]+1: out[-1][1] = i
        else: out.append([i,i])
    return out


@lru_cache(maxsize=1)
def indexed_components():
    with gzip.open(ROOT/"assets/scs-catalogue/source-index.json.gz","rt") as f:
        entries=json.load(f)["entries"]
    result={}
    for entry in entries:
        if entry.get("kind")=="ship-component" and entry.get("hull"):
            result.setdefault((entry["hull"],entry["source"]),set()).update(entry.get("elements",[]))
    return result


def prune_unused_definitions(root):
    """Discard unused bitmap masks without changing any referenced artwork."""
    if not any(n.tag in (S+"image",S+"feImage") for n in root.iter()): return
    definitions=[n for n in root.iter(S+"defs")]
    owners={}
    for defs in definitions:
        for child in defs:
            for n in child.iter():
                if n.get("id"): owners[n.get("id")]=child
    def references(n):
        for key,value in n.attrib.items():
            yield from re.findall(r"url\(#([^)]*)\)",value)
            if key.split("}")[-1]=="href" and value.startswith("#"): yield value[1:]
    def visible(n):
        if n.tag==S+"defs": return
        yield n
        for c in n: yield from visible(c)
    pending=[ref for n in visible(root) for ref in references(n)]
    used=set()
    while pending:
        ref=pending.pop()
        owner=owners.get(ref)
        if owner is None or owner in used: continue
        used.add(owner)
        pending.extend(ref for n in owner.iter() for ref in references(n))
    for defs in definitions:
        for child in list(defs):
            if child not in used and any(n.tag in (S+"image",S+"feImage") for n in child.iter()):
                defs.remove(child)


def check_vectors(root):
    ids=[n.get("id") for n in root.iter() if n.get("id")]
    if len(ids)!=len(set(ids)): raise ValueError("Duplicate SVG IDs")
    present=set(ids)
    for n in root.iter():
        if n.tag in (S+"image",S+"feImage",S+"foreignObject",S+"script"):
            raise ValueError("Non-vector or executable source content")
        for key,value in n.attrib.items():
            refs=re.findall(r"url\(#([^)]*)\)",value)
            if key.split("}")[-1]=="href":
                if not value.startswith("#"): raise ValueError("External SVG reference")
                refs.append(value[1:])
            if set(refs)-present: raise ValueError("Missing SVG reference")

def plan_one(seed, hull):
    if hull["id"] != seed["hullId"]: raise ValueError("Hull ID differs")
    data = local(seed["source"]).read_bytes()
    if sha(data) != seed["sourceSha256"]: raise ValueError("Source digest differs")
    root, leaves = source_tree(data)
    with tempfile.NamedTemporaryFile(suffix=".svg") as temp:
        ET.ElementTree(root).write(temp, encoding="utf-8", xml_declaration=True)
        temp.flush()
        q = subprocess.run(["inkscape", temp.name, "--query-all"], text=True,
                           capture_output=True, check=True)
    boxes = {}
    for line in q.stdout.splitlines():
        try:
            ident,x,y,w,h = line.rsplit(",",4)
            boxes[ident] = tuple(map(float,(x,y,w,h)))
        except ValueError: continue
    wanted=set(seed["indexedElements"])
    available={n.get("id") for n in root.iter() if n.get("id")}
    if wanted-available: raise ValueError("Indexed source elements missing")
    parents={child:parent for parent in root.iter() for child in parent}
    def indexed(n):
        while n is not None:
            if n.get("id") in wanted: return True
            n=parents.get(n)
        return False
    rects = [c["rect"] for c in cells(hull)]
    if not rects: raise ValueError("No registered damage cells")
    selected, bounds = [], []
    for i,n in enumerate(leaves):
        b = boxes.get(n.get("id"))
        if not b or b[2]<=0 or b[3]<=0:
            if indexed(n): selected.append(i)
            continue
        # Keep complete source objects around the registered cells, plus all
        # source-indexed component objects. No new component paths are drawn.
        if indexed(n) or (not (b[2]>600 and b[3]>780) and any(intersects(b,r,18) for r in rects)):
            selected.append(i); bounds.append(b)
    if not bounds: raise ValueError("No source vectors near registered cells")
    x=min([b[0] for b in bounds]+[r[0] for r in rects])
    y=min([b[1] for b in bounds]+[r[1] for r in rects])
    X=max([b[0]+b[2] for b in bounds]+[r[2] for r in rects])
    Y=max([b[1]+b[3] for b in bounds]+[r[3] for r in rects])
    clipped=False
    if X-x>612 or Y-y>792 or x<0 or y<0 or X>612 or Y>792:
        # The original SVG is displayed within its page viewport. Objects can
        # extend outside that viewport, but no tracked cell may be clipped.
        page=list(map(float,root.get("viewBox","").split()))
        if page not in ([0,0,612,792],[144,100,612,792]) or any(r[0]<0 or r[1]<0 or r[2]>612 or r[3]>792 for r in rects):
            raise ValueError("Source vector bounds exceed page")
        x,y,X,Y=max(0,x),max(0,y),min(612,X),min(792,Y)
        clipped=True
    scale=min(391/(X-x),541/(Y-y),1)
    tx=107+(391-(X-x)*scale)/2-x*scale
    ty=237+(541-(Y-y)*scale)/2-y*scale
    return {k:v for k,v in seed.items() if k!="indexedElements"} | {
        "sourceRecordSha256":sha(canonical(hull)), "leafCount":len(leaves),
        "selectedRanges":ranges(selected), **({"clipToSourcePage":True} if clipped else {}), "transform":{"scale":round(scale,9),
        "translate":[round(tx,9),round(ty,9)]}, "status":"visual-review-required"}


def safe_plan(args):
    seed, hull = args
    seed=dict(seed)
    seed.setdefault("indexedElements",sorted(indexed_components().get((seed["hullId"],seed["source"]),set())))
    try: return plan_one(seed, hull)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        return {"hullId": seed["hullId"], "error": str(exc).replace(str(ROOT) + "/", "")}


def transformed_cell(cell, transform):
    scale=transform["scale"]; x,y=transform["translate"]
    return [round(v*scale+d,6) for v,d in zip(cell["rect"],(x,y,x,y))]


def display_record(hull):
    """Prepare a review-only display copy. Never infer unrecorded hit ranges."""
    view=copy.deepcopy(hull)
    notes=[]
    for name in ("turnCost","turnDelay"):
        divisor=view.pop(name+"Divisor",None)
        if divisor is not None and name+"Ratio" not in view:
            try:
                ratio=1/Fraction(str(divisor))
                printed=view.get(name)
                if printed and all(n == -(-i*ratio.numerator//ratio.denominator)
                                   for i,n in enumerate(printed,1)):
                    view[name+"Ratio"]={"numerator":ratio.numerator,"denominator":ratio.denominator}
                else: notes.append(name+" divisor needs review")
            except (ValueError,ZeroDivisionError,TypeError):
                notes.append(name+" divisor needs review")
    for name in ("pivotCost","rollCost"):
        value=view.get(name)
        if value is not None and not (isinstance(value,list) and len(value)==2):
            del view[name]; notes.append(name+" needs review")
    charts=view.get("hitCharts")
    if isinstance(charts,dict):
        if "side" in charts:
            for key in ("port","starboard"):
                if key not in charts: charts[key]=copy.deepcopy(charts["side"])
        required=("forward","port","starboard","aft","primary")
        missing=[k for k in required if k not in charts]
        if missing:
            notes.append("Unrecorded hit charts: "+", ".join(missing))
            for key in missing: charts[key]=[[1,20,"not_recorded"]]
        if set(charts)-set(required):
            notes.append("Additional hit charts retained in source record")
        view["hitCharts"]={k:charts[k] for k in required}
    else:
        notes.append("Hit charts not recorded")
        view["hitCharts"]={k:[[1,20,"not_recorded"]] for k in ("forward","port","starboard","aft","primary")}
    overrides=view.get("hitLocationOverrides",{})
    valid=("forward","port","starboard","aft","primary")
    if set(overrides)-set(valid):
        notes.append("Additional hit-location overrides retained in source record")
        view["hitLocationOverrides"]={k:v for k,v in overrides.items() if k in valid}
    composer=module("bulk_composer","compose.py")
    sheet=composer.ship_sheet_module()
    slots=composer.templates_module().manifest("standard-ship")["slots"]
    fields,_=sheet.fields(view,{},slots)
    overrides={}
    for key,slot in slots.items():
        if slot.get("required") and key not in fields:
            if "table" in slot: continue
            overrides[key]="Unknown"
            notes.append("Unrecorded field: "+key)
    return view,notes,overrides


def build(plan, hull, display_policy=None):
    if hull["id"] != plan["hullId"] or sha(canonical(hull)) != plan["sourceRecordSha256"]:
        raise ValueError("Hull record differs")
    data=local(plan["source"]).read_bytes()
    if sha(data)!=plan["sourceSha256"]: raise ValueError("Source digest differs")
    root,leaves=source_tree(data)
    if plan.get("clipToSourcePage"): root.set("overflow","hidden")
    if len(leaves)!=plan["leafCount"]: raise ValueError("Source leaf count differs")
    indices=[i for a,b in plan["selectedRanges"] for i in range(a,b+1)]
    if not indices or indices!=sorted(set(indices)) or indices[-1]>=len(leaves) or indices[0]<0:
        raise ValueError("Invalid source selection")
    keep={leaves[i] for i in indices}; leaf_set=set(leaves)
    def prune(n):
        for child in list(n):
            tag=child.tag.split("}")[-1]
            if tag in ("defs","metadata","namedview","clipPath","style"): continue
            if child in leaf_set:
                if child not in keep: n.remove(child)
            else:
                prune(child)
                if len(child)==0: n.remove(child)
    prune(root)
    prune_unused_definitions(root)
    wanted=indexed_components().get((hull["id"],plan["source"]),set())
    if not wanted: raise ValueError("No indexed component selections")
    present={n.get("id") for n in root.iter() if n.get("id")}
    if wanted-present: raise ValueError("Indexed component vectors lost")
    ids={n.get("id"):"s5-"+n.get("id") for n in root.iter() if n.get("id")}
    for n in root.iter():
        for k,v in list(n.attrib.items()):
            if k=="id": n.set(k,ids[v])
            else:
                v=re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+ids.get(m[1],m[1])+")",v)
                if k.split("}")[-1]=="href" and v.startswith("#"): v="#"+ids.get(v[1:],v[1:])
                n.set(k,v)
    composer=module("bulk_composer","compose.py")
    cards=sorted({m["weaponId"] for m in hull.get("weaponMounts",[])})
    view,notes,overrides=(display_policy or display_record)(hull)
    shell=composer.compose({"template":"standard-ship","shipData":{"record":view,"fieldOverrides":overrides},"fitText":True,
            "inventoryLayout":{"hitLabels":{"not_recorded":"Not recorded"}},
            "placements":[{"id":"shared-card-"+i,"region":"weaponCards"} for i in cards]})
    composer.validate_template_sheet(shell)
    tr=plan["transform"]; tx,ty=tr["translate"]
    diagram=ET.Element(S+"g",{"data-preserved-diagram":"1",
        "transform":f"translate({tx} {ty}) scale({tr['scale']})"})
    diagram.append(root); shell.insert(0,diagram)
    for cell in cells(hull):
        x,y,X,Y=transformed_cell(cell,tr)
        if x<105 or y<235 or X>500 or Y>780: raise ValueError("Damage cell outside diagram area")
    check_vectors(shell)
    meta=ET.SubElement(shell,S+"metadata",{"data-bulk-migration":"1"})
    meta.text=canonical({"hullId":hull["id"],"sourceSha256":plan["sourceSha256"],
        "sourceRecordSha256":plan["sourceRecordSha256"],"transform":tr,
        "status":"visual-review-required","displayNotes":notes}).decode()
    return ET.tostring(shell,encoding="utf-8",xml_declaration=True)


def safe_build(args):
    plan, hull, directory = args
    try:
        data = build(plan, hull)
        if directory:
            target = Path(directory)
            target.mkdir(parents=True, exist_ok=True)
            (target / (hull["id"] + ".svg")).write_bytes(data)
        return {"hullId":hull["id"], "svgSha256":sha(data),
                "systems":len(hull["scs"]["systems"]),
                "damageCells":len(cells(hull)), "mounts":len(hull.get("weaponMounts", [])),
                "displayNotes":display_record(hull)[1]}
    except (ValueError, OSError, KeyError, subprocess.SubprocessError) as exc:
        return {"hullId":plan["hullId"], "error":str(exc).replace(str(ROOT) + "/", "")}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=("plan","build","verify"))
    parser.add_argument("--plans",type=Path,default=PLAN)
    parser.add_argument("--output-dir",type=Path)
    parser.add_argument("--jobs",type=int,default=1)
    parser.add_argument("--report",type=Path,default=PLAN.with_name("build-report.json"))
    args=parser.parse_args()
    plans=json.loads(args.plans.read_text())["sheets"]
    if args.action=="plan":
        hs=hulls([p["hullModule"] for p in plans])
        with ProcessPoolExecutor(max_workers=args.jobs) as pool:
            results=list(pool.map(safe_plan,zip(plans,hs)))
        if not args.output_dir: parser.error("plan requires --output-dir")
        args.output_dir.mkdir(parents=True,exist_ok=True)
        (args.output_dir/"sheet-plans.json").write_text(json.dumps({"version":1,"sheets":[r for r in results if "error" not in r], "exceptions":[r for r in results if "error" in r]},
            separators=(",",":"),ensure_ascii=False)+"\n")
        return
    if args.action=="build" and not args.output_dir: parser.error("build requires --output-dir")
    hs=hulls([p["hullModule"] for p in plans])
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        results=list(pool.map(safe_build,((p,h,str(args.output_dir) if args.action=="build" else None)
                                         for p,h in zip(plans,hs))))
    report={"version":1,"built":[r for r in results if "error" not in r],
            "exceptions":[r for r in results if "error" in r]}
    if args.action=="verify":
        expected=json.loads(args.report.read_text())
        if report!=expected: raise SystemExit("Bulk sheet build differs from the recorded report")
    if args.output_dir:
        args.output_dir.mkdir(parents=True,exist_ok=True)
        (args.output_dir/"build-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({"sheets":len(plans),"built":len(report["built"]),
                      "exceptions":report["exceptions"]}))



if __name__=="__main__": main()
