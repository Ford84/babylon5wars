"""List, preview and insert source-backed SVG fragments into a draft SCS."""
import argparse
import copy
import hashlib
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

def catalogue():
    data = json.loads((CAT / "catalogue.json").read_text())
    if data["version"] != 1:
        raise ValueError("Unsupported catalogue version")
    return {e["id"]: e for e in data["entries"]}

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
    path = CAT / entry["file"]
    if path.parent != CAT or hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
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
        "data-catalogue-id":entry["id"],"data-catalogue-sha256":entry["sha256"]})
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
    entries=list(catalogue().values())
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
    sub.add_parser("list")
    show=sub.add_parser("show"); show.add_argument("id")
    prev=sub.add_parser("preview"); prev.add_argument("output")
    build=sub.add_parser("compose"); build.add_argument("plan"); build.add_argument("output"); build.add_argument("--base")
    args=p.parse_args()
    if args.command=="list":
        for e in catalogue().values():
            print(e["kind"],e["id"],e["viewBox"][2:])
    elif args.command=="show":
        print(json.dumps(catalogue()[args.id],indent=2))
    elif args.command=="preview":
        write_new(args.output,preview())
    else:
        plan=json.loads(pathlib.Path(args.plan).read_text())
        write_new(args.output,compose(plan,args.base))

if __name__=="__main__":
    main()
