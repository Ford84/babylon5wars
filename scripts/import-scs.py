"""Reproducible original SCS PDF to editable SVG conversion.

Usage: python scripts/import-scs.py source.pdf public/images/ship-live.svg --report report.json
Install the pinned scripts/scs-requirements.txt. Unknown fonts fail closed unless
explicitly mapped in a reviewed JSON file. No source PDFs or font binaries copied.
"""
import argparse
import hashlib
import json
import pathlib
import xml.etree.ElementTree as ET
import fitz

SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
FONTS = {"City": "City", "BadlocICG": "Badloc ICG",
         "EngraversGothicBT": "Engravers Gothic BT",
         "OmniBlack": "Omni Black", "OCR": "OCR-A BT"}
PINNED_VERSION = "1.26.7"

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def normalize_pdf_placeholders(root):
    """Preserve one character per source position, including nested tspans."""
    for element in root.iter():
        if element.text:
            # PDF tab placeholders occupy a positioned glyph but draw no ink.
            element.text = element.text.replace("\ufffd", " ")

def convert_bytes(pdf, font_map=None):
    if fitz.VersionBind != PINNED_VERSION:
        raise ValueError(f"Expected PyMuPDF {PINNED_VERSION}, got {fitz.VersionBind}")
    mapping = dict(FONTS)
    if font_map:
        for key, value in font_map.items():
            if key in FONTS or not isinstance(value, str) or not value.strip():
                raise ValueError(f"Invalid reviewed font override: {key}")
            mapping[key] = value
    with fitz.open(stream=pdf, filetype="pdf") as doc:
        if len(doc) != 1:
            raise ValueError("Expected a single-page SCS PDF")
        page = doc[0]
        if tuple(page.rect) != (0, 0, 612, 792) or page.rotation != 0:
            raise ValueError("Unexpected SCS page coordinates or rotation")
        root = ET.fromstring(page.get_svg_image(text_as_path=False))
    if root.get("viewBox") != "0 0 612 792":
        raise ValueError("Unexpected SVG viewBox")
    normalize_pdf_placeholders(root)
    fonts = {}
    unknown = set()
    count = 0
    for element in root.iter():
        if element.tag == f"{{{SVG}}}text":
            family = element.get("font-family")
            italic = element.get("font-style") == "italic"
            if family not in mapping:
                unknown.add(str(family))
                continue
            target = "City Medium Italic" if family == "City" and italic else mapping[family]
            element.set("font-family", target)
            element.set("font-weight", "500" if family == "City" and not italic else "400")
            fonts[family + (":italic" if italic else "")] = target
            count += 1

    if unknown:
        raise ValueError("Unmapped fonts: " + ", ".join(sorted(unknown)))
    if not count:
        raise ValueError("No editable text extracted")
    result = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    report = {"source_sha256": sha256(pdf), "svg_sha256": sha256(result),
              "pymupdf": fitz.VersionBind, "viewBox": root.get("viewBox"),
              "editable_text_elements": count, "font_mapping": fonts,
              "reviewed_overrides": dict(font_map or {}),
              "geometry_elements": sum(1 for e in root.iter()
                if e.tag in {f"{{{SVG}}}{tag}" for tag in ("path", "rect", "use", "image")}),
              "visual_acceptance": "pending"}
    return result, report

def convert(source, destination, report_path=None, font_map=None, schematic=None):
    pdf = pathlib.Path(source).read_bytes()
    data, report = convert_bytes(pdf, font_map)
    # Original path-based companion and editable SVG from the same PDF.
    if schematic:
        if pathlib.Path(schematic).resolve() == pathlib.Path(destination).resolve():
            raise ValueError('Static and editable SVG paths must be distinct')
        with fitz.open(stream=pdf, filetype='pdf') as doc:
            static = doc[0].get_svg_image(text_as_path=True).encode('utf-8')
        output_static = pathlib.Path(schematic)
        output_static.parent.mkdir(parents=True, exist_ok=True)
        output_static.write_bytes(static)
    output = pathlib.Path(destination)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(data)
    if report_path:
        path = pathlib.Path(report_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{destination}: {report['editable_text_elements']} editable text elements")


def reconstruct_bytes(pdf, base, target, recipe, font_map=None):
    """Reconstruct draft art from reviewed regions of the exact original PDF.
    Never infer a weapon, generate a registration receipt or change game data."""
    import math
    import importlib.util
    import copy
    import re
    def require(ok,message):
        if not ok: raise ValueError(message)
    def rect(v):
        require(isinstance(v,list) and len(v)==4 and all(isinstance(n,(int,float)) and
            not isinstance(n,bool) and math.isfinite(n) for n in v),"Invalid rectangle")
        x,y,X,Y=v
        require(0<=x<X<=612 and 0<=y<Y<=792,"Rectangle outside SCS")
        return tuple(v)
    def inside(a,b,t=0):
        return a[0]-t<=b[0] and a[1]-t<=b[1] and a[2]+t>=b[2] and a[3]+t>=b[3]
    def overlap(a,b):
        return max(a[0],b[0])<min(a[2],b[2]) and max(a[1],b[1])<min(a[3],b[3])
    def same(a,b): return max(abs(x-y) for x,y in zip(a,b))<=.35
    def evidence(item):
        require(isinstance(item.get("evidence"),str) and item["evidence"].strip(),"Edit needs source evidence")
    def cells(record):
        result=[]
        for s in record["scs"]["systems"]:
            require(len(s["damageBoxes"])==s["boxes"],"Incomplete registered track")
            result.extend(rect(b["rect"]) for b in s["damageBoxes"])
        for track in record.get("smallCraftDamageTracks",{}).get("ordinaryShuttles",[]):
            result.extend(rect(b["rect"]) for b in track)
        require(result and len(set(result))==len(result),"Missing or duplicate registered cells")
        return result
    digest=sha256(pdf)
    require(recipe.get("sourceSha256")==digest,"Recipe source digest mismatch")
    for record in (base,target):
        require(record["source"]["sha256"]==digest and record["source"]["page"]==1,"Record source mismatch")
    require(recipe.get("baseId")==base["id"] and recipe.get("targetId")==target["id"] and
        base["id"]!=target["id"],"Configuration mismatch")
    require(target.get("historicalRefitOf")==base["id"],"Use the original base record for cumulative recipes")
    year=target.get("servicePeriod",{}).get("start",target.get("serviceYear"))
    require(recipe.get("year")==year and recipe.get("points")==target["combatPoints"],"Refit date or points mismatch")
    erase=[]
    for item in recipe.get("erase",[]):
        evidence(item)
        a=rect(item["rect"])
        require(not any(overlap(a,b) for b in erase),"Overlapping erase regions")
        erase.append(a)
    require(erase,"No artwork edits supplied")
    copies=[]
    for item in recipe.get("copy",[]):
        evidence(item)
        a,b=rect(item["source"]),rect(item["destination"])
        require(abs((a[2]-a[0])-(b[2]-b[0]))<.001 and abs((a[3]-a[1])-(b[3]-b[1]))<.001,
                "Source regions must not be scaled")
        require(any(inside(e,b) for e in erase),"Copy must fit within erased region")
        require(not any(overlap(b,d) for _,d in copies),"Overlapping copy destinations")
        copies.append((a,b))
    live,report=convert_bytes(pdf,font_map)
    root=ET.fromstring(live)
    ns="{"+SVG+"}"
    ET.register_namespace("inkscape","http://www.inkscape.org/namespaces/inkscape")
    spec=importlib.util.spec_from_file_location("scs_audit",pathlib.Path(__file__).with_name("audit-scs.py"))
    audit=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    with fitz.open(stream=pdf,filetype="pdf") as doc:
        original=audit.rectangles(doc[0])
    old,new=cells(base),cells(target)
    for e in erase:
        require(not any(overlap(e,b) and not inside(e,b) for b in old+new),"Erase cuts registered damage cell")
    projected=[b for b in original if not any(overlap(e,b) for e in erase)]
    for a,b in copies:
        require(not any(overlap(a,c) and not inside(a,c,.01) for c in original),"Copy cuts source square")
        dx,dy=b[0]-a[0],b[1]-a[1]
        projected.extend((c[0]+dx,c[1]+dy,c[2]+dx,c[3]+dy) for c in original if inside(a,c,.01))
    used=set()
    for b in new:
        matches=[i for i,c in enumerate(projected) if i not in used and same(b,c)]
        require(len(matches)==1,"Missing or ambiguous source damage cell: "+str(b))
        used.add(matches[0])
    retired=[b for b in old if not any(same(b,c) for c in new)]
    for b in retired:
        require(not any(same(b,c) for c in projected),"Retired cell remains visible: "+str(b))
    prefix="historical-reconstruction-"
    require(not any(e.get("id","").startswith(prefix) for e in root.iter()),"Reserved SVG ID collision")
    children=list(root)
    original_paths=list(root.iter(ns+"path"))
    for child in children: root.remove(child)
    defs=ET.SubElement(root,ns+"defs")
    def clone_art(group,token):
        # Expand source groups before static outlining. Inkscape leaves text
        # in referenced defs untouched. Rename internal IDs in each copy.
        nodes=[copy.deepcopy(child) for child in children]
        ids={e.get("id"):prefix+token+"-"+e.get("id") for child in nodes
             for e in child.iter() if e.get("id")}
        for child in nodes:
            for e in child.iter():
                if e.get("id") in ids: e.set("id",ids[e.get("id")])
                for name,value in list(e.attrib.items()):
                    if name.endswith("href") and value.startswith("#") and value[1:] in ids:
                        e.set(name,"#"+ids[value[1:]])
                    elif "url(#" in value:
                        e.set(name,re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+ids.get(m[1],m[1])+")",value))
            group.append(child)
    def outline(a):
        x,y,X,Y=a
        return f"M{x} {y}H{X}V{Y}H{x}Z"
    def clip(name,path):
        ident=prefix+name
        cp=ET.SubElement(defs,ns+"clipPath",{"id":ident,"clipPathUnits":"userSpaceOnUse"})
        ET.SubElement(cp,ns+"path",{"d":path,"clip-rule":"evenodd","fill-rule":"evenodd"})
        return "url(#"+ident+")"
    ET.SubElement(root,ns+"rect",{"x":"0","y":"0","width":"612","height":"792","fill":"#ffffff"})
    # Some retired weapon symbols obscure the hull outline underneath.
    # Restore only reviewed original path geometry, clipped to erased regions.
    background=recipe.get("restoreBackground")
    if background:
        evidence(background)
        regions=[rect(v) for v in background["regions"]]
        require(regions and len(set(regions))==len(regions) and all(a in erase for a in regions),
                "Background regions must be distinct erased regions")
        require(not any(overlap(a,b) for a in regions for b in new),"Background overlaps active cells")
        g=ET.SubElement(root,ns+"g",{"clip-path":clip("background","".join(outline(a) for a in regions))})
        for item in background["paths"]:
            index=item["index"]
            require(isinstance(index,int) and 0<=index<len(original_paths),"Invalid background path index")
            path=original_paths[index]
            require(sha256(path.get("d","").encode())==item["dSha256"],"Background path geometry mismatch")
            require(not path.get("id") and not any("url(" in v for v in path.attrib.values()),
                    "Background path must be self-contained")
            # Only direct paths inside an untransformed source layer can be
            # transplanted without changing their original page coordinates.
            require(any(path in list(child) and child.tag==ns+"g" and
                        not any(k in child.attrib for k in ("transform","clip-path","mask","opacity"))
                        for child in children),"Background path parent requires review")
            g.append(copy.deepcopy(path))
    g=ET.SubElement(root,ns+"g",{"clip-path":clip("base",outline((0,0,612,792))+
                    "".join(outline(a) for a in erase))})
    clone_art(g,"base")
    for i,(a,b) in enumerate(copies):
        g=ET.SubElement(root,ns+"g",{"clip-path":clip("copy-"+str(i),outline(b))})
        translated=ET.SubElement(g,ns+"g",{"transform":f"translate({b[0]-a[0]} {b[1]-a[1]})"})
        clone_art(translated,"copy-"+str(i))
    # Source-reviewed glyph origins; no guessed font or automatic text reflow.
    allowed=set(report["font_mapping"].values())
    for item in recipe.get("labels",[]):
        evidence(item)
        b=rect(item["rect"])
        require(any(inside(e,b) for e in erase),"Label must be in erased region")
        require(not any(overlap(b,c) for c in new),"Label overlaps registered cell")
        require(item.get("font") in allowed,"Label font not mapped from original")
        text,xs,y,size=item.get("text"),item.get("x"),item.get("y"),item.get("size")
        require(isinstance(text,str) and text and isinstance(xs,list) and len(xs)==len(text)
            and all(isinstance(x,(int,float)) and math.isfinite(x) and b[0]<=x<b[2] for x in xs)
            and isinstance(y,(int,float)) and b[1]<y<=b[3] and isinstance(size,(int,float))
            and 0<size<=b[3]-b[1],"Invalid positioned label")
        t=ET.SubElement(root,ns+"text",{"font-family":item["font"],
             "font-weight":"500" if item["font"]=="City" else "400","font-size":str(size),
             "fill":"#231f20","{http://www.w3.org/XML/1998/namespace}space":"preserve"})
        ET.SubElement(t,ns+"tspan",{"x":" ".join(map(str,xs)),"y":str(y)}).text=text
    result=ET.tostring(root,encoding="utf-8",xml_declaration=True)
    return result,{**report,"svg_sha256":sha256(result),"targetId":target["id"],"serviceYear":year,
        "combatPoints":target["combatPoints"],"matchedRegisteredCells":len(new),"retiredCells":len(retired),
        "unassignedSourceSquares":len(projected)-len(used),"registrationAllowed":False,"visual_acceptance":"pending",
        "limitations":["Region and cell checks do not prove weapon, armour, arc, chart or label correctness.",
                       "Review remaining source squares, glyph positions, clipping and both rendered SVGs."]}


def reconstruct_cli(args):
    import subprocess
    import tempfile
    parser=argparse.ArgumentParser(description="Prepare source-backed historical SCS artwork drafts")
    parser.add_argument("source")
    for name in ("base-record","target-record","recipe","output"): parser.add_argument("--"+name,required=True)
    parser.add_argument("--font-map")
    p=parser.parse_args(args)
    load=lambda path:json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    data,report=reconstruct_bytes(pathlib.Path(p.source).read_bytes(),load(p.base_record),load(p.target_record),
                                  load(p.recipe),load(p.font_map) if p.font_map else None)
    out=pathlib.Path(p.output)
    if out.exists(): raise ValueError("Output directory must be new")
    for family in set(report["font_mapping"].values()):
        faces=subprocess.check_output(["fc-match","-f","%{family}",family],text=True).split(",")
        if family not in [f.strip() for f in faces]:
            raise ValueError("Install actual mapped font: "+family)
    with tempfile.TemporaryDirectory() as temp:
        live=pathlib.Path(temp)/"draft-live.svg"
        static=pathlib.Path(temp)/"draft-schematic.svg"
        live.write_bytes(data)
        subprocess.run(["inkscape",str(live),"--export-text-to-path","--export-plain-svg",
                        "--export-filename="+str(static)],check=True)
        static_data=static.read_bytes()
        root=ET.fromstring(static_data)
        # Inkscape intentionally leaves whitespace-only text objects. They
        # have no printed ink; remove only those, never visible glyphs.
        ns="{"+SVG+"}"
        for parent in root.iter():
            for child in list(parent):
                if child.tag==ns+"text" and not "".join(child.itertext()).strip():
                    parent.remove(child)
        static_data=ET.tostring(root,encoding="utf-8",xml_declaration=True)
        if root.get("viewBox")!="0 0 612 792" or any(root.iter(ns+"text")):
            raise ValueError("Static export did not preserve coordinates or outline text")
        out.mkdir(parents=True,exist_ok=False)
        (out/"draft-live.svg").write_bytes(data)
        (out/"draft-schematic.svg").write_bytes(static_data)
        report["staticSha256"]=sha256(static_data)
        (out/"reconstruction-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))

if __name__ == "__main__":
    import sys
    if sys.argv[1:2] == ["--reconstruct"]:
        reconstruct_cli(sys.argv[2:])
        sys.exit(0)
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("destination")
    parser.add_argument("--report")
    parser.add_argument("--schematic", help="Optional original path-based SVG companion")
    parser.add_argument("--font-map", help="Reviewed JSON object mapping additional PDF font families to installed CSS faces")
    args = parser.parse_args()
    convert(args.source, args.destination, args.report,
            json.loads(pathlib.Path(args.font_map).read_text(encoding="utf-8")) if args.font_map else None, args.schematic)
