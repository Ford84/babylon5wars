"""List, preview and insert source-backed SVG fragments into a draft SCS."""
import argparse
import copy
import hashlib
import gzip
import importlib.util
from functools import lru_cache
import json
import math
import pathlib
import re
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = ROOT / "assets/scs-catalogue"
SVG = "http://www.w3.org/2000/svg"
S = "{" + SVG + "}"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
XML = "{http://www.w3.org/XML/1998/namespace}"

@lru_cache(maxsize=1)
def source_index():
    with gzip.open(CAT/"source-index.json.gz","rt",encoding="utf-8") as f:
        return json.load(f)

@lru_cache(maxsize=1)
def artwork_module():
    spec=importlib.util.spec_from_file_location("scs_source_artwork",pathlib.Path(__file__).with_name("source-artwork.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def catalogue():
    data = json.loads((CAT / "catalogue.json").read_text())
    if data["version"] != 1:
        raise ValueError("Unsupported catalogue version")
    entries={e["id"]: e for e in data["entries"]}
    for e in json.loads((CAT/"record-cards.json").read_text()):
        if e["id"] in entries:raise ValueError("Duplicate catalogue ID")
        entries[e["id"]]=e
    for e in json.loads((CAT/"arc-catalogue.json").read_text())["entries"]:
        if e["id"] in entries:raise ValueError("Duplicate catalogue ID")
        entries[e["id"]]=e
    for e in source_index()["entries"]:
        if e["id"] in entries:raise ValueError("Duplicate catalogue ID")
        entries[e["id"]]=e
    return entries

def finite(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError("Expected a finite coordinate")
    return value

def overlaps(a, b):
    x,y,w,h = a
    X,Y,W,H = b
    return x < X+W and X < x+w and y < Y+H and Y < y+h

def rect(value):
    if not isinstance(value, list) or len(value) != 4:
        raise ValueError("Expected [x,y,width,height]")
    x,y,w,h = map(finite,value)
    if w <= 0 or h <= 0:
        raise ValueError("Rectangle must have positive dimensions")
    return x,y,w,h

def parse_svg(path):
    raw = pathlib.Path(path).read_bytes()
    if b"<!DOCTYPE" in raw.upper() or b"<!ENTITY" in raw.upper():
        raise ValueError("DTD and entities are not supported")
    root = ET.fromstring(raw)
    if root.tag != S+"svg":
        raise ValueError("Expected an SVG root")
    return root

@lru_cache(maxsize=None)
def font_metrics(family):
    # FontTools is already used by the SCS import tools. It is needed only
    # when changing a field, not when inserting an unchanged fragment.
    from fontTools.ttLib import TTFont
    fonts = {"City": "city-medium.ttf", "Engravers Gothic BT": "EngraversGothic BT Regular.ttf"}
    if family not in fonts:
        raise ValueError("Unsupported editable font: " + str(family))
    font = TTFont(ROOT / "public/fonts" / fonts[family])
    cmap = font.getBestCmap()
    widths = font["hmtx"].metrics
    return cmap, widths

def text_width(value, family):
    cmap, widths = font_metrics(family)
    if any(ord(c) not in cmap for c in value):
        raise ValueError("Replacement contains an unsupported glyph")
    return sum(widths[cmap[ord(c)]][0] for c in value)

def fragment(entry, fields=None):
    if "elements" in entry:
        if fields:raise ValueError("Edit positioned source glyphs in the SVG editor")
        if not entry["elements"]:raise ValueError("Selection requires source review")
        source=entry["source"]
        art=artwork_module()
        if "gridScale" in entry:
            data=json.loads((CAT/"arc-catalogue.json").read_text())
            reference=data["gridReference"]
            return art.extract_symbol(entry,source_index()["sources"][source],
                reference,data["sources"][reference["source"]])
        return art.extract_symbol(entry,source_index()["sources"][source])
    path = CAT / entry["file"]
    if not path.resolve().is_relative_to(CAT.resolve()) or hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
        raise ValueError("Catalogue fragment digest mismatch: " + entry["id"])
    root = parse_svg(path)
    fields = fields or {}
    if not isinstance(fields,dict) or set(fields) - set(entry["fields"]):
        raise ValueError("Unknown text field for " + entry["id"])
    for node in root.iter(S+"text"):
        key = node.get("data-field")
        if key not in fields or fields[key] == entry["fields"][key]:
            continue
        value = fields[key]
        # Only short, single-line replacements. The original positioned glyphs
        # are retained for untouched fields.
        original = entry["fields"][key]
        if not isinstance(value,str) or not value or len(value) > len(original) or "\n" in value or "\r" in value:
            raise ValueError("Replacement must be one line no longer than the original: " + key)
        family = node.get("font-family")
        if text_width(value,family) > text_width(original,family):
            raise ValueError("Replacement exceeds original text width: " + key)
        spans = list(node)
        if spans:
            if len(spans) != 1 or spans[0].tag != S+"tspan" or len(spans[0]):
                raise ValueError("Unsupported text layout: " + key)
            span = spans[0]
            xs = span.get("x", "").split()
            if not xs:
                raise ValueError("Missing positioned text origin: " + key)
            span.set("x", xs[0])
            span.text = value
        else:
            node.text = value
        node.set("data-original-text",original)
    return root

def arc_metadata(entry):
    """Return catalogue bearings; artwork alone does not verify a mount."""
    if entry.get("kind") != "weapon-arc":
        raise ValueError("Expected a weapon arc catalogue entry")
    start,end,coverage=(entry[k] for k in ("start","end","coverageDegrees"))
    if any(isinstance(v,bool) or not isinstance(v,int) for v in (start,end,coverage)):
        raise ValueError("Arc bearings must be integer degrees")
    if not (0<=start<360 and 0<=end<360 and 0<coverage<=360):
        raise ValueError("Invalid arc bearings")
    if coverage == 360 and start != 0:
        raise ValueError("Full-circle arcs must start at zero")
    if coverage != ((end-start)%360 or 360):
        raise ValueError("Arc coverage does not match its bearings")
    return {"start":start,"end":360 if coverage==360 else end,
            "coverageDegrees":coverage,"verified":False}

def place(parent, entry, item, index, used_ids):
    x,y = finite(item["x"]),finite(item["y"])
    vx,vy,w,h = rect(entry["viewBox"])
    source = fragment(entry,item.get("fields"))
    prefix = f"scscat-{index}-"
    ids = {n.get("id"):prefix+n.get("id") for n in source.iter() if n.get("id")}
    if len(set(ids.values())) != len(ids) or any(v in used_ids for v in ids.values()):
        raise ValueError("SVG ID collision")
    used_ids.update(ids.values())
    for node in source.iter():
        for key,value in list(node.attrib.items()):
            if key == "id":
                node.set(key,ids[value])
            elif key.split("}")[-1] == "href" and value.startswith("#"):
                if value[1:] not in ids:
                    raise ValueError("Unresolved SVG reference")
                node.set(key,"#"+ids[value[1:]])
            elif "url(" in value:
                def replace(match):
                    target=match.group(1)
                    if target not in ids:
                        raise ValueError("Unresolved SVG reference")
                    return "url(#"+ids[target]+")"
                node.set(key,re.sub(r"url\(#([^)]*)\)",replace,value))
    group = ET.SubElement(parent,S+"g",{
        "transform":f"translate({x-vx:g} {y-vy:g})",
        "data-catalogue-id":entry["id"],"data-catalogue-sha256":entry.get("sha256") or source_index()["sources"][entry["source"]]})
    if entry.get("kind")=="weapon-arc":
        arc=arc_metadata(entry)
        group.attrib.update({"data-arc-start":str(arc["start"]),
            "data-arc-end":str(arc["end"]),
            "data-arc-coverage-degrees":str(arc["coverageDegrees"]),
            "data-arc-bearing-reference":"bow-clockwise",
            "data-arc-verified":"false"})
    group.extend(list(source))
    return x,y,w,h

def compose(plan, base=None):
    entries = catalogue()
    if base is None:
        root = ET.Element(S+"svg",{"viewBox":"0 0 612 792","width":"612","height":"792"})
    else:
        root = parse_svg(base)
    viewport = rect(list(map(float,root.get("viewBox","").replace(","," ").split())))
    used_ids = {n.get("id") for n in root.iter() if n.get("id")}
    occupied = [rect(r) for r in plan.get("occupied",[])]
    for i,item in enumerate(plan.get("placements",[])):
        if item.get("id") not in entries:
            raise ValueError("Unknown catalogue ID: " + str(item.get("id")))
        entry=entries[item["id"]]
        x,y=finite(item["x"]),finite(item["y"])
        _,_,w,h=rect(entry["viewBox"])
        box=(x,y,w,h)
        X,Y,W,H=viewport
        if x<X or y<Y or x+w>X+W or y+h>Y+H:
            raise ValueError("Placement outside sheet: "+entry["id"])
        if any(overlaps(box,r) for r in occupied):
            raise ValueError("Placement overlaps a reserved area: "+entry["id"])
        place(root,entry,item,i,used_ids)
        occupied.append(box)
    return root

def preview():
    entries=[e for e in catalogue().values() if e["id"] in
             {v["id"] for v in json.loads((CAT/"catalogue.json").read_text())["entries"]}]
    # Each item stays at its original scale. Labels sit outside the artwork.
    cellw,cellh=200,155
    root=ET.Element(S+"svg",{"viewBox":f"0 0 {cellw*3} {cellh*math.ceil(len(entries)/3)}",
                              "width":str(cellw*3),"height":str(cellh*math.ceil(len(entries)/3))})
    ET.SubElement(root,S+"rect",{"width":"100%","height":"100%","fill":"white"})
    used=set()
    for i,e in enumerate(entries):
        x=(i%3)*cellw+10
        y=(i//3)*cellh+25
        t=ET.SubElement(root,S+"text",{"x":str(x),"y":str(y-8),"font-family":"sans-serif","font-size":"11"})
        t.text=e["id"]
        place(root,e,{"x":x,"y":y},i,used)
    return root

def write_new(path,root):
    # Never overwrite a source sheet or an existing draft.
    with pathlib.Path(path).open("xb") as out:
        ET.ElementTree(root).write(out,encoding="utf-8",xml_declaration=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="command",required=True)
    listing=sub.add_parser("list")
    listing.add_argument("--kind",choices=["weapon-card","ship-component","weapon-arc"])
    search=sub.add_parser("search"); search.add_argument("query")
    search.add_argument("--kind",choices=["weapon-card","ship-component","weapon-arc"])
    weapon=sub.add_parser("weapon"); weapon.add_argument("id")
    arc=sub.add_parser("arc",help="Look up a source arc by clockwise bearings from bow")
    arc.add_argument("start",type=int);arc.add_argument("end",type=int)
    arc_info=sub.add_parser("arc-info",help="Read mechanical bearings by catalogue ID")
    arc_info.add_argument("id")
    sub.add_parser("audit")
    show=sub.add_parser("show"); show.add_argument("id")
    prev=sub.add_parser("preview"); prev.add_argument("output")
    build=sub.add_parser("compose"); build.add_argument("plan"); build.add_argument("output"); build.add_argument("--base")
    args=p.parse_args()
    if args.command in ("list","search"):
        query=getattr(args,"query","").lower().split()
        for e in catalogue().values():
            if args.kind and e["kind"]!=args.kind:continue
            hay=" ".join(str(e.get(k,"")) for k in ("id","label","source","weaponId","systemKind")).lower()
            if all(q in hay for q in query):
                print(e["kind"],e["id"],e.get("label",""),e.get("status","source-selection"))
    elif args.command=="arc":
        full=args.start==0 and args.end==360
        if not full and (not (0<=args.start<360 and 0<=args.end<360) or args.start==args.end):
            raise ValueError("Use distinct bearings from 0 to 359, or 0 360 for a full arc")
        key="arc-000-000" if full else f"arc-{args.start:03d}-{args.end:03d}"
        entry=catalogue().get(key)
        if entry is None:
            raise ValueError("No source artwork for "+key+"; search --kind weapon-arc")
        print(json.dumps({"artwork":entry,"arc":arc_metadata(entry)},indent=2))
    elif args.command=="arc-info":
        entry=catalogue().get(args.id)
        if entry is None:raise ValueError("Unknown catalogue ID: "+args.id)
        print(json.dumps({"id":entry["id"],"bearingReference":"bow-clockwise",
            "arc":arc_metadata(entry)},indent=2))
    elif args.command=="weapon":
        records=json.loads((CAT/"weapon-records.json").read_text())
        if args.id not in records:raise ValueError("Unknown weapon record")
        matches=[{"id":e["id"],"status":e.get("status"),"source":e.get("source",e.get("file")),
                  "kind":e["kind"]} for e in catalogue().values() if e.get("weaponId")==args.id]
        print(json.dumps({"record":records[args.id],"artworkCandidates":matches},indent=2))
    elif args.command=="audit":
        print((CAT/"index-summary.json").read_text())
    elif args.command=="show":
        print(json.dumps(catalogue()[args.id],indent=2))
    elif args.command=="preview":
        write_new(args.output,preview())
    else:
        plan=json.loads(pathlib.Path(args.plan).read_text())
        write_new(args.output,compose(plan,args.base))

if __name__=="__main__":
    main()

