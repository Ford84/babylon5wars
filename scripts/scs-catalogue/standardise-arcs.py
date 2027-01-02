"""Standardise arc grids and sector scale from the selected source artwork.

Run after build-arcs.py and before build-arc-previews.py. Requires Inkscape.
The optional raw-preview directory is useful when checking an existing catalogue.
"""
import argparse
import importlib.util
import json
import math
import pathlib
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"
spec=importlib.util.spec_from_file_location("source_artwork",pathlib.Path(__file__).with_name("source-artwork.py"))
art=importlib.util.module_from_spec(spec);spec.loader.exec_module(art)
ET.register_namespace("","http://www.w3.org/2000/svg")
ET.register_namespace("xlink","http://www.w3.org/1999/xlink")
REFERENCE="arc-300-060"
CANVAS=[-10,-10,20,20]

def measure(root,folder):
    for n in root:
        if n.get("data-arc-layer"):n.set("id","measure-"+n.get("data-arc-layer"))
    path=folder/"measure.svg"
    ET.ElementTree(root).write(path,encoding="utf-8",xml_declaration=True)
    output=subprocess.check_output(["inkscape",str(path),"--query-all"],stderr=subprocess.DEVNULL,text=True)
    bounds={}
    for line in output.splitlines():
        parts=line.split(",")
        if len(parts)==5 and parts[0] in ("measure-grid","measure-sector"):
            bounds[parts[0]]=list(map(float,parts[1:]))
    if len(bounds)!=2:raise ValueError("Missing arc layers")
    return bounds

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--raw-previews",type=pathlib.Path)
    args=p.parse_args()
    path=CAT/"arc-catalogue.json"
    data=json.loads(path.read_text())
    entries=data["entries"]
    reference=next(e for e in entries if e["id"]==REFERENCE)
    if "sourceViewBox" in reference:
        raise ValueError("Rebuild the raw index with build-arcs.py first")
    measured={}
    with tempfile.TemporaryDirectory() as d:
        for e in entries:
            if args.raw_previews:
                root=ET.parse(args.raw_previews/(e["id"]+".svg")).getroot()
            else:
                root=art.extract_raw_symbol(e,data["sources"][e["source"]])
            measured[e["id"]]=measure(root,pathlib.Path(d))
    _,_,rw,rh=measured[REFERENCE]["measure-grid"]
    target=math.hypot(rw,rh)
    data["gridReference"]={k:reference[k] for k in ("id","source","elements","sectorElements","gridElements","center","viewBox")}
    for e in entries:
        _,_,w,h=measured[e["id"]]["measure-grid"]
        if w<=0 or h<=0:raise ValueError("Empty grid: "+e["id"])
        scale=target/math.hypot(w,h)
        sx,sy,sw,sh=measured[e["id"]]["measure-sector"]
        vx,vy,_,_=e["viewBox"];cx,cy=e["center"];cx-=vx;cy-=vy
        extent=max(abs(sx-cx),abs(sx+sw-cx),abs(sy-cy),abs(sy+sh-cy))*scale
        if extent>9.5:raise ValueError(f"Sector exceeds canvas: {e['id']} ({extent:.2f})")
        e["sourceViewBox"]=e["viewBox"]
        e["viewBox"]=list(CANVAS)
        e["gridScale"]=round(scale,8)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
    print(f"Standardised {len(entries)} arcs using {REFERENCE}.")

if __name__=="__main__":main()
