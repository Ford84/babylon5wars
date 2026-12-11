"""Verify a stage-4 draft pack against the exact registered records and original archive.
Optional --render produces actual-font *drafts* in a new directory.
Never writes to public/, ship-imports/, activation receipts, or source files.
"""
import argparse
import copy
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import re
import zipfile
import xml.etree.ElementTree as ET
import fitz

ROOT=Path(__file__).resolve().parent.parent
NS="{http://www.w3.org/2000/svg}"
def sibling(name):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(name+".py"))
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def require(ok,msg):
    if not ok:raise ValueError(msg)
def sha(data):return hashlib.sha256(data).hexdigest()
def rect(r):
    require(len(r)==4 and all(isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) for v in r),"Invalid rectangle")
    x,y,X,Y=r
    require(0<=x<X<=612 and 0<=y<Y<=792,"Rectangle outside page")
    return tuple(r)
def overlap(a,b):return max(a[0],b[0])<min(a[2],b[2]) and max(a[1],b[1])<min(a[3],b[3])
def intersection(a,b):
    return (max(a[0],b[0]),max(a[1],b[1]),min(a[2],b[2]),min(a[3],b[3]))
def union_rects(rs):
    """Rectangular union as non-overlapping vertical strips. Same path, no masks."""
    if not rs:return []
    xs=sorted({v for r in rs for v in (r[0],r[2])})
    result=[]
    for x,X in zip(xs,xs[1:]):
        intervals=sorted((r[1],r[3]) for r in rs if r[0]<X and r[2]>x)
        merged=[]
        for y,Y in intervals:
            if merged and y<=merged[-1][1]:merged[-1][1]=max(Y,merged[-1][1])
            else:merged.append([y,Y])
        result.extend((x,y,X,Y) for y,Y in merged)
    return result
def area(r):return (r[2]-r[0])*(r[3]-r[1])
def covered(r,regions):
    return abs(area(r)-sum(area(q) for q in union_rects([intersection(r,a) for a in regions if overlap(r,a)])))<=.01
def path(rs):
    return "".join(f"M{x} {y}H{X}V{Y}H{x}Z" for x,y,X,Y in rs)
def record_cells(h):
    cs=[]
    for s in h["scs"]["systems"]:
        require(len(s["damageBoxes"])==s["boxes"],"Incomplete track "+s["id"])
        cs.extend(rect(b["rect"]) for b in s["damageBoxes"])
    for track in h.get("smallCraftDamageTracks",{}).get("ordinaryShuttles",[]):
        cs.extend(rect(b["rect"]) for b in track)
    return cs
def match_cells(h,source):
    used=set()
    for b in record_cells(h):
        matches=[i for i,c in enumerate(source) if max(abs(a-d) for a,d in zip(b,c))<=.35]
        require(len(matches)==1 and matches[0] not in used,h["id"]+" ambiguous/missing source cell "+str(b))
        used.add(matches[0])
    return used
def validate_edits(recipe,h,source,active,known):
    require(recipe.get("candidateOnly") is True and recipe.get("registrationAllowed") is False,"Expected draft recipe")
    require(recipe["targetId"]==h["id"] and recipe["sourceSha256"]==h["source"]["sha256"],"Source identity mismatch")
    require(recipe["year"]==h["servicePeriod"]["start"] and recipe["points"]==h["combatPoints"],"Era mismatch")
    erase=[rect(e["rect"]) for e in recipe["erase"]]
    require(all(e.get("evidence") for e in recipe["erase"]),"Missing erase evidence")
    require(not any(overlap(e,source[i]) for e in erase for i in active| (set(range(len(source)))-known)),"Erases active or unknown cells")
    inactive=known-active
    require(all(covered(source[i],erase) for i in inactive),"Inactive damage cells remain")
    require(recipe["activeCells"]==len(active) and recipe["inactiveCellsCovered"]==len(inactive),"Draft geometry counts mismatch")
    restore=[rect(r) for r in recipe["hullRestoreRegions"]]
    require(all(covered(r,erase) for r in restore),"Hull restoration outside erased region")
    copies=[]
    for item in recipe.get("copy",[]):
        a,b=rect(item["source"]),rect(item["destination"])
        require(item.get("evidence"),"Missing card source evidence")
        require(abs(a[2]-a[0]-b[2]+b[0])<.001 and abs(a[3]-a[1]-b[3]+b[1])<.001,"Scaled source copy")
        require(not any(overlap(a,c) for c in source),"Copied source includes damage cells")
        require(covered(b,erase) and not any(overlap(b,d) for _,d in copies),"Copy overlaps or falls outside erases")
        copies.append((a,b))
    for l in recipe["labels"]:
        b=rect(l["rect"])
        require(l.get("evidence") and not any(overlap(b,source[i]) for i in active),"Label intersects active damage")
        require(isinstance(l["text"],str) and len(l["x"])==len(l["text"]) and all(math.isfinite(x) for x in l["x"]) and math.isfinite(l["y"]) and 0<l["size"]<=30,"Invalid positioned label")
    return erase,restore,copies

def render_draft(pdf,recipe,geometry,converter):
    """Use original vector geometry and game fonts; result still draft-only."""
    erase,restore,copies=geometry
    live,report=converter.convert_bytes(pdf)
    root=ET.fromstring(live)
    children=list(root)
    paths=list(root.iter(NS+"path"))
    for child in children:root.remove(child)
    defs=ET.SubElement(root,NS+"defs")
    def clip(id,d):
        c=ET.SubElement(defs,NS+"clipPath",{"id":id,"clipPathUnits":"userSpaceOnUse"})
        ET.SubElement(c,NS+"path",{"d":d,"clip-rule":"evenodd","fill-rule":"evenodd"})
        return "url(#"+id+")"
    ET.SubElement(root,NS+"rect",{"width":"612","height":"792","fill":"#ffffff"})
    if restore:
        g=ET.SubElement(root,NS+"g",{"clip-path":clip("stage4-batch-hull",path(union_rects(restore)))})
        for item in recipe["hullSourcePaths"]:
            p=paths[item["index"]]
            require(sha(p.get("d","").encode())==item["dSha256"],"Hull source path fingerprint mismatch")
            require(p in children or any(p in list(c) and c.tag==NS+"g" and not any(k in c.attrib for k in ("transform","clip-path","mask","opacity")) for c in children),"Hull source parent requires review")
            g.append(copy.deepcopy(p))
    g=ET.SubElement(root,NS+"g",{"clip-path":clip("stage4-batch-base",path([(0,0,612,792)]+union_rects(erase)))})
    for c in children:g.append(copy.deepcopy(c))
    for i,(a,b) in enumerate(copies):
        g=ET.SubElement(root,NS+"g",{"clip-path":clip("stage4-batch-card-"+str(i),path([b]))})
        g=ET.SubElement(g,NS+"g",{"transform":f"translate({b[0]-a[0]} {b[1]-a[1]})"})
        nodes=[copy.deepcopy(c) for c in children]
        ids={e.get("id"):f"stage4-batch-copy-{i}-"+e.get("id") for c in nodes for e in c.iter() if e.get("id")}
        for c in nodes:
            for e in c.iter():
                if e.get("id") in ids:e.set("id",ids[e.get("id")])
                for k,v in list(e.attrib.items()):
                    if k.endswith("href") and v.startswith("#") and v[1:] in ids:e.set(k,"#"+ids[v[1:]])
                    elif "url(#" in v:e.set(k,re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+ids.get(m[1],m[1])+")",v))
            g.append(c)
    for l in recipe["labels"]:
        require(l["font"] in converter.OUTLINE_FONTS,"Unknown actual-font family")
        t=ET.SubElement(root,NS+"text",{"font-family":l["font"],"font-weight":"500" if l["font"]=="City" else "400","font-size":str(l["size"]),"fill":"#231f20","{http://www.w3.org/XML/1998/namespace}space":"preserve"})
        ET.SubElement(t,NS+"tspan",{"x":" ".join(map(str,l["x"])),"y":str(l["y"])}).text=l["text"]
    data=ET.tostring(root,encoding="utf-8",xml_declaration=True)
    static,font_report=converter.outline_positioned_text(data,ROOT/"public/fonts")
    return data,static,font_report

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("archive",help="Original Centauri archive")
    ap.add_argument("draft_pack",help="Stage 4 draft ZIP")
    ap.add_argument("--output",required=True)
    ap.add_argument("--render",action="store_true",help="Generate exact-font candidate static/live SVGs")
    args=ap.parse_args()
    out=Path(args.output)
    require(not out.exists(),"Output directory must be new")
    # Refuse any output within the checkout, even through a symlink.
    require(ROOT.resolve() not in [out.resolve(),*out.resolve().parents],"Use output outside the repository")
    manifest=json.loads((ROOT/"docs/historical-scs/stage4-batch-manifest.json").read_text())
    inv=json.loads((ROOT/"docs/historical-scs/centauri-duplicate-source-inventory.json").read_text())
    wanted={x["id"]:x for x in manifest["configurations"]}
    audit=sibling("audit-scs")
    planner=sibling("scs-refits")
    converter=sibling("import-scs")
    reports=[]
    out.mkdir(parents=True,exist_ok=False)
    with zipfile.ZipFile(args.archive) as archive, zipfile.ZipFile(args.draft_pack) as pack:
        source_by_digest={}
        for name in archive.namelist():
            if name.lower().endswith(".pdf"):
                data=archive.read(name);source_by_digest[sha(data)]=name
        for family in inv["families"]:
            ids=[x["id"] for x in family["configurations"]]
            if not any(i in wanted for i in ids):continue
            pdf=archive.read(source_by_digest[family["sourceSha256"]])
            require(sha(pdf)==family["sourceSha256"],"Source digest mismatch")
            records=[json.loads((ROOT/"ship-imports"/i/"ship.json").read_text()) for i in ids]
            require(all(h["source"]["sha256"]==family["sourceSha256"] and h["source"]["page"]==1 for h in records),"Registered source mismatch")
            with fitz.open(stream=pdf,filetype="pdf") as doc:
                require(len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0,"Unexpected source layout")
                source=planner.deduplicate_vector_cells(audit.rectangles(doc[0]))
            matched=[match_cells(h,source) for h in records]
            known=set().union(*matched)
            require(len(known)==len(source),"Unassigned source geometry")
            for h,active in zip(records,matched):
                ident=h["id"]
                if ident not in wanted:continue
                recipe_bytes=pack.read("artwork/"+ident+"/draft-edits.json")
                require(sha(recipe_bytes)==wanted[ident]["recipeSha256"],"Draft recipe hash mismatch: "+ident)
                recipe=json.loads(recipe_bytes)
                geometry=validate_edits(recipe,h,source,active,known)
                report={"id":ident,"activeCells":len(active),"inactiveCells":len(known-active),"status":"geometry-validated-draft","registrationAllowed":False}
                if args.render:
                    a,b,fonts=render_draft(pdf,recipe,geometry,converter)
                    dest=out/ident;dest.mkdir()
                    (dest/"draft-live.svg").write_bytes(a);(dest/"draft-schematic.svg").write_bytes(b)
                    report.update({"status":"actual-font-draft","liveSha256":sha(a),"staticSha256":sha(b),"fonts":fonts})
                reports.append(report)
                print(ident,report["status"],flush=True)
    require({x["id"] for x in reports}==set(wanted),"Batch incomplete")
    (out/"report.json").write_text(json.dumps({"status":"draft-only","registrationAllowed":False,"configurations":reports},indent=2)+"\n")
if __name__=="__main__":main()
