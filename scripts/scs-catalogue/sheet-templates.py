"""Load and fill source-derived SCS sheet templates."""
import hashlib
import json
import math
import pathlib
import re
import xml.etree.ElementTree as ET
from functools import lru_cache

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEMPLATES = ROOT / "assets/scs-catalogue/templates"
S = "{http://www.w3.org/2000/svg}"
METRICS = ROOT / "assets/scs-catalogue/template-font-metrics.json"

def names():
    return sorted(p.stem for p in TEMPLATES.glob("*.json"))

def manifest(name):
    if not isinstance(name,str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",name):
        raise ValueError("Invalid sheet template ID")
    path = TEMPLATES / (name+".json")
    if not path.is_file(): raise ValueError("Unknown sheet template: "+name)
    m = json.loads(path.read_text())
    if m["id"] != name or m["version"] != 1: raise ValueError("Unsupported sheet template")
    return m

def bounds(value):
    if not isinstance(value,list) or len(value)!=4 or any(
        isinstance(n,bool) or not isinstance(n,(int,float)) or not math.isfinite(n) for n in value):
        raise ValueError("Invalid template bounds")
    x,y,w,h=value
    if w<=0 or h<=0: raise ValueError("Invalid template size")
    return x,y,w,h

def contains(outer, inner):
    x,y,w,h=outer
    X,Y,W,H=inner
    return X>=x-1e-7 and Y>=y-1e-7 and X+W<=x+w+1e-7 and Y+H<=y+h+1e-7

def shell(m):
    name=m["shell"]
    if pathlib.Path(name).name!=name or not name.endswith(".svg"): raise ValueError("Invalid shell path")
    data=(TEMPLATES/name).read_bytes()
    if hashlib.sha256(data).hexdigest()!=m["shellSha256"]: raise ValueError("Template shell digest mismatch")
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper(): raise ValueError("Unsupported template XML")
    root=ET.fromstring(data)
    if root.tag!=S+"svg" or root.get("data-template-id")!=m["id"]: raise ValueError("Invalid template shell")
    if list(map(float,root.get("viewBox","").split()))!=m["page"]: raise ValueError("Template page mismatch")
    page=bounds(m["page"])
    for key,region in m["regions"].items():
        if not contains(page,bounds(region["bounds"])): raise ValueError("Region outside page: "+key)
        gap=region.get("gap",0)
        if isinstance(gap,bool) or not isinstance(gap,(int,float)) or not math.isfinite(gap) or gap<0:
            raise ValueError("Invalid region gap: "+key)
    slots=[n.get("data-slot") for n in root.iter() if n.get("data-slot")]
    if len(slots)!=len(set(slots)) or set(slots)!=set(m["slots"]): raise ValueError("Template slots mismatch")
    return root

@lru_cache(maxsize=None)
def font(family):
    metrics=json.loads(METRICS.read_text())
    if family not in metrics: raise ValueError("Unsupported template font: "+str(family))
    entry=metrics[family]
    path=ROOT/"public/fonts"/entry["file"]
    if hashlib.sha256(path.read_bytes()).hexdigest()!=entry["sha256"]:
        raise ValueError("Template font changed; rebuild template font metrics: "+family)
    return entry["advances"],entry["unitsPerEm"]

def text_width(value, family, size):
    advances,units=font(family)
    if any(str(ord(c)) not in advances for c in value):
        raise ValueError("Unsupported glyph in template field")
    return sum(advances[str(ord(c))] for c in value)*size/units

def fill(name, fields, allow_incomplete=False, fit_text=False):
    m=manifest(name)
    root=shell(m)
    if not isinstance(fields,dict): raise ValueError("Template fields must be an object")
    unknown=set(fields)-set(m["slots"])
    if unknown: raise ValueError("Unknown template fields: "+", ".join(sorted(unknown)))
    missing=[key for key,slot in m["slots"].items() if slot.get("required") and fields.get(key) in (None,"")]
    if missing and not allow_incomplete: raise ValueError("Missing required template fields: "+", ".join(missing))
    if missing: root.set("data-template-incomplete","true")
    for node in root.iter():
        key=node.get("data-slot")
        if not key: continue
        slot=m["slots"][key]
        value=fields.get(key)
        if "table" in slot:
            table=slot["table"]
            if value is not None and (not isinstance(value,list) or len(value)!=table["columns"]):
                raise ValueError("Expected "+str(table["columns"])+" table cells for "+key)
            for span in node:
                if span.get("data-column") is None: continue
                cell="" if value is None else value[int(span.get("data-column"))]
                if isinstance(cell,bool) or not isinstance(cell,(str,int,float)) or (isinstance(cell,float) and not math.isfinite(cell)):
                    raise ValueError("Invalid table cell for "+key)
                cell=str(cell)
                if any(ord(c)<32 for c in cell) or text_width(cell,node.get("font-family"),float(node.get("font-size")))>table["cellWidth"]-1:
                    raise ValueError("Table cell exceeds its allotted width: "+key)
                span.text=cell
            continue
        if value is None or value=="": value=""
        elif isinstance(value,bool) or not isinstance(value,(str,int,float)):
            raise ValueError("Expected a single-line value for "+key)
        if isinstance(value,float) and not math.isfinite(value): raise ValueError("Invalid number for "+key)
        value=str(value)
        if any(ord(c)<32 for c in value): raise ValueError("Expected a single-line value for "+key)
        rendered=slot.get("prefix","")+value
        size=float(node.get("font-size"))
        width=text_width(rendered,node.get("font-family"),size)
        if width > slot["maxWidth"]+1e-6:
            if not fit_text or size*slot["maxWidth"]/width < size*.38:
                raise ValueError("Template field exceeds its allotted width: "+key)
            node.set("font-size",str(round(size*slot["maxWidth"]/width*.995,4)))
        span=node.find(S+"tspan")
        span.text=rendered
        if fit_text and key=="shipName" and rendered:
            span.set("textLength",str(round(min(width,slot["maxWidth"]*.96),4)))
            span.set("lengthAdjust","spacingAndGlyphs")
    return root,m

def locate(item, entry, m, occupied):
    """Resolve a named region to an explicit top-left placement."""
    key=item["region"]
    if key not in m["regions"]: raise ValueError("Unknown template region: "+str(key))
    region=m["regions"][key]
    if region.get("protected"): raise ValueError("Protected template region: "+key)
    area=bounds(region["bounds"])
    ax,ay,aw,ah=area
    _,_,w,h=bounds(entry["viewBox"])
    gap=region.get("gap",0)
    if ("x" in item)!=("y" in item): raise ValueError("Specify both x and y or neither")
    if "x" in item:
        x,y=item["x"],item["y"]
        if isinstance(x,bool) or isinstance(y,bool) or not all(isinstance(v,(int,float)) and math.isfinite(v) for v in (x,y)):
            raise ValueError("Invalid placement coordinates")
    else:
        x,y=ax,ay
        while y+h<=ay+ah+1e-7:
            blockers=[r for r in occupied if x<r[0]+r[2] and r[0]<x+w and
                y-gap<r[1]+r[3]-1e-8 and r[1]<y+h+gap-1e-8]
            if not blockers: break
            y=max(r[1]+r[3]+gap for r in blockers)
    if not contains(area,(x,y,w,h)): raise ValueError("Component does not fit region: "+key)
    return {**item,"x":x,"y":y}
