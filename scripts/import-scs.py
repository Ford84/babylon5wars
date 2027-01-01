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
    import fitz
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

def convert(source, destination, report_path=None, font_map=None, schematic=None, font_dir=None):
    pdf = pathlib.Path(source).read_bytes()
    data, report = convert_bytes(pdf, font_map)
    # Outline the reviewed live typography. MuPDF's PDF outlines may use a
    # fallback when the source PDF does not embed its fonts.
    static = None
    if schematic:
        if pathlib.Path(schematic).resolve() == pathlib.Path(destination).resolve():
            raise ValueError('Static and editable SVG paths must be distinct')
        directory = font_dir or pathlib.Path(__file__).resolve().parent.parent / "public" / "fonts"
        static, outline_report = outline_positioned_text(data, directory)
        report.update(outline_report)
        report["static_sha256"] = sha256(static)
    # Complete all font checks before writing either output.
    output = pathlib.Path(destination)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(data)
    if static is not None:
        output_static = pathlib.Path(schematic)
        output_static.parent.mkdir(parents=True, exist_ok=True)
        output_static.write_bytes(static)
    if report_path:
        path = pathlib.Path(report_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{destination}: {report['editable_text_elements']} editable text elements")


def reconstruct_bytes(pdf, base, target, recipe, font_map=None):
    """Reconstruct draft art from reviewed regions of the exact original PDF.
    Never infer a weapon, generate a registration receipt or change game data."""
    import fitz
    if recipe.get('candidateOnly') is True:
        raise ValueError('Automatic candidate recipe requires source and layout review before reconstruction')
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
    require(recipe.get("baseId")==base["id"] and recipe.get("targetId")==target["id"],"Configuration mismatch")
    if base["id"]==target["id"]:
        require(base==target and base.get("servicePeriod") and not base.get("historicalRefitOf"),
                "Base reconstruction must use the same original historical record")
    else:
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
        refit_spec=importlib.util.spec_from_file_location('scs_refits_geometry',pathlib.Path(__file__).with_name('scs-refits.py'))
        refit_geometry=importlib.util.module_from_spec(refit_spec)
        refit_spec.loader.exec_module(refit_geometry)
        original=refit_geometry.deduplicate_vector_cells(audit.rectangles(doc[0]))
        source_text=[tuple(s["bbox"]) for b in doc[0].get_text("dict")["blocks"]
                     for l in b.get("lines",[]) for s in l["spans"] if s["text"].strip()]
    old,new=cells(base),cells(target)
    for e in erase:
        require(not any(overlap(e,b) and not inside(e,b) for b in old+new),"Erase cuts registered damage cell")
    for e in erase:
        require(not any(overlap(e,b) and not inside(e,b,.01) for b in original),
                "Erase cuts source vector square")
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
    if "expectedUnassignedSourceSquares" in recipe:
        require(len(projected)-len(used)==recipe["expectedUnassignedSourceSquares"],
                "Unassigned source-square count differs from recipe")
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
            require(path in children or any(path in list(child) and child.tag==ns+"g" and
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
        if item.get("overlayBlank") is True:
            require(not any(overlap(b,t) for t in source_text),"Blank label overlaps printed source text")
            require(not any(overlap(b,e) for e in erase),"Blank label intersects erased region")
            require(not any(overlap(b,d) for _,d in copies),"Blank label overlaps copied artwork")
        else:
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



# Actual bundled CSS faces and internal PostScript names.
OUTLINE_FONTS = {
    "City": ("city-medium.ttf", "CityMedium"),
    "City Medium Italic": ("City MediumItalic.ttf", "CityMediumItalic"),
    "Badloc ICG": ("Badloc ICG.ttf", "BadlocICG"),
    "Engravers Gothic BT": ("EngraversGothic BT Regular.ttf", "EngraversGothicBT-Regular"),
    "Omni Black": ("OmniBlackRegular.ttf", "OmniBlack"),
    "OCR-A BT": ("OCR-a___.ttf", "OCRAbyBT-Regular"),
}

def outline_positioned_text(svg, font_directory):
    """Outline mapped text without system font fallback, retaining source origins."""
    import math
    import io
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    root = ET.fromstring(svg)
    ns = "{" + SVG + "}"
    prefix = "scs-actual-glyph-"
    if any(e.get("id", "").startswith(prefix) for e in root.iter()):
        raise ValueError("Reserved glyph ID collision")
    defs = ET.Element(ns + "defs")
    root.insert(0, defs)
    fonts, provenance, glyphs = {}, {}, {}
    count = 0
    text_nodes = list(root.iter(ns + "text"))
    parents = {child: parent for parent in root.iter() for child in parent}
    excluded = {"font-family", "font-weight", "font-size", "font-style", "x", "y",
                "text-anchor", "textLength", "lengthAdjust",
                "{http://www.w3.org/XML/1998/namespace}space"}
    for element in text_nodes:
        family = element.get("font-family")
        if family not in OUTLINE_FONTS:
            raise ValueError("No bundled outline mapping for " + str(family))
        if family not in fonts:
            filename, postscript = OUTLINE_FONTS[family]
            data = (pathlib.Path(font_directory) / filename).read_bytes()
            font = TTFont(io.BytesIO(data))
            if font["name"].getDebugName(6) != postscript:
                raise ValueError("Bundled font identity mismatch: " + family)
            fonts[family] = (font, font.getBestCmap(), font.getGlyphSet())
            provenance[family] = {"file": filename, "postscript": postscript, "sha256": sha256(data)}
        font, cmap, gs = fonts[family]
        style = element.get("font-style", "normal")
        if style != "normal" and not (style == "italic" and family == "City Medium Italic"):
            raise ValueError("Unsupported positioned text style")
        if element.get("stroke", "none") != "none" or element.get("style"):
            raise ValueError("Unsupported positioned text styling")
        group = ET.Element(ns + "g", {k:v for k,v in element.attrib.items() if k not in excluded})
        if len(element):
            if element.text and element.text.strip():
                raise ValueError("Mixed positioned text is unsupported")
            spans = list(element)
        else:
            spans = [element]
        for span in spans:
            if span is not element and (span.tag != ns + "tspan" or len(span) or (span.tail and span.tail.strip())):
                raise ValueError("Unsupported positioned text structure")
            if span is not element and any(k not in {"x","y","font-size","fill","text-anchor",
                    "textLength","lengthAdjust"} and not k.startswith("data-") for k in span.attrib):
                raise ValueError("Unsupported tspan attributes")
            value = span.text or ""
            try:
                xs = [float(x) for x in span.get("x", "").split()]
                ys = [float(y) for y in span.get("y", "").split()]
                size = float(span.get("font-size", element.get("font-size", "nan")))
            except ValueError as exc:
                raise ValueError("Invalid positioned glyph coordinates") from exc
            if len(xs) not in (1, len(value)) or len(ys) != 1 or not math.isfinite(size) or size <= 0 or not all(map(math.isfinite, xs + ys)):
                raise ValueError("Incomplete positioned glyph coordinates")
            scale = size / font["head"].unitsPerEm
            names = []
            for ch in value:
                name = cmap.get(ord(ch))
                if not name:
                    raise ValueError("Missing actual-font glyph: " + family + " " + repr(ch))
                names.append(name)
            explicit = len(xs) == len(value) and len(xs) > 1
            anchor = span.get("text-anchor", element.get("text-anchor", "start"))
            length = span.get("textLength")
            adjustment = span.get("lengthAdjust", "spacing")
            if explicit and (anchor != "start" or length is not None):
                raise ValueError("Unsupported adjustment of explicitly positioned glyphs")
            advances = [font["hmtx"].metrics[name][0] * scale for name in names]
            width = sum(advances)
            stretch = 1.0
            gap = 0.0
            if length is not None:
                target = float(length)
                if not math.isfinite(target) or target < 0 or not width:
                    raise ValueError("Invalid text length")
                if adjustment == "spacingAndGlyphs":
                    stretch = target / width
                elif adjustment == "spacing" and len(value) > 1:
                    gap = (target - width) / (len(value) - 1)
                elif target != width:
                    raise ValueError("Unsupported text length adjustment")
                width = target
            if anchor not in ("start", "middle", "end"):
                raise ValueError("Unsupported text anchor")
            origin = xs[0] - (width / 2 if anchor == "middle" else width if anchor == "end" else 0)
            span_group = ET.SubElement(group, ns + "g", {k:v for k,v in span.attrib.items()
                if span is not element and (k == "fill" or k.startswith("data-"))})
            for i, (ch, name) in enumerate(zip(value, names)):
                x = xs[i] if explicit else origin
                origin += advances[i] * stretch + gap
                if ch.isspace():
                    continue
                key = (family, name)
                if key not in glyphs:
                    pen = SVGPathPen(gs)
                    gs[name].draw(pen)
                    d = pen.getCommands()
                    if not d:
                        raise ValueError("Empty visible glyph: " + family + " " + repr(ch))
                    gid = prefix + str(len(glyphs))
                    glyphs[key] = gid
                    ET.SubElement(defs, ns + "path", {"id":gid, "d":d})
                attrs = {"{http://www.w3.org/1999/xlink}href":"#" + glyphs[key],
                    "transform":f"translate({x:.8f} {ys[0]:.8f}) scale({scale*stretch:.10f} {-scale:.10f})"}
                ET.SubElement(span_group, ns + "use", attrs)
                count += 1
        group.tail = element.tail
        parent = parents[element]
        index = list(parent).index(element)
        parent.remove(element)
        parent.insert(index, group)
    if not count or list(root.iter(ns + "text")):
        raise ValueError("Static outlining incomplete")
    for font, _, _ in fonts.values():
        font.close()
    return ET.tostring(root, encoding="utf-8", xml_declaration=True), {
        "fontOutlines":provenance, "outlinedGlyphs":count}


def outline_cli(args):
    parser = argparse.ArgumentParser(description="Outline an existing mapped SCS SVG with project fonts")
    parser.add_argument("source")
    parser.add_argument("destination")
    parser.add_argument("--font-dir", default=str(pathlib.Path(__file__).resolve().parent.parent / "public" / "fonts"))
    p = parser.parse_args(args)
    source, destination = pathlib.Path(p.source), pathlib.Path(p.destination)
    if source.resolve() == destination.resolve():
        raise ValueError("Source and destination must be distinct")
    data, report = outline_positioned_text(source.read_bytes(), p.font_dir)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)
    print(json.dumps(report, indent=2, sort_keys=True))


def reconstruct_cli(args):
    parser=argparse.ArgumentParser(description="Prepare source-backed historical SCS artwork drafts")
    parser.add_argument("source")
    for name in ("base-record","target-record","recipe","output"): parser.add_argument("--"+name,required=True)
    parser.add_argument("--font-map")
    parser.add_argument("--font-dir",default=str(pathlib.Path(__file__).resolve().parent.parent/"public"/"fonts"))
    p=parser.parse_args(args)
    load=lambda path:json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    data,report=reconstruct_bytes(pathlib.Path(p.source).read_bytes(),load(p.base_record),load(p.target_record),
                                  load(p.recipe),load(p.font_map) if p.font_map else None)
    out=pathlib.Path(p.output)
    if out.exists(): raise ValueError("Output directory must be new")
    static_data,outline_report=outline_positioned_text(data,p.font_dir)
    report.update(outline_report)
    out.mkdir(parents=True,exist_ok=False)
    (out/"draft-live.svg").write_bytes(data)
    (out/"draft-schematic.svg").write_bytes(static_data)
    report["staticSha256"]=sha256(static_data)
    (out/"reconstruction-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))


def plan_refits_cli(args):
    import fitz
    import importlib.util
    parser=argparse.ArgumentParser(description="Propose historical SCS reconstruction recipes for registered source family")
    parser.add_argument("source")
    parser.add_argument("--base-record",required=True)
    parser.add_argument("--target-record",action="append",default=[])
    parser.add_argument("--output",required=True)
    p=parser.parse_args(args)
    load=lambda path:json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    def sibling(name):
        spec=importlib.util.spec_from_file_location(name,pathlib.Path(__file__).with_name(name+".py"))
        mod=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    out=pathlib.Path(p.output)
    if out.exists(): raise ValueError("Output directory must be new")
    pdf=pathlib.Path(p.source).read_bytes()
    with fitz.open(stream=pdf,filetype="pdf") as doc:
        if len(doc)!=1: raise ValueError("Expected single-page original SCS")
        page=doc[0]
        plan=sibling("scs-refits").plan_historical(page,sibling("audit-scs").rectangles(page),
            load(p.base_record),[load(v) for v in p.target_record],sha256(pdf))
    out.mkdir(parents=True,exist_ok=False)
    (out/"refit-plan.json").write_text(json.dumps(plan,indent=2)+"\n",encoding="utf-8")
    for config in plan["configurations"]:
        (out/("candidate-"+str(config["year"])+".json")).write_text(
            json.dumps(config["candidateRecipe"],indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"status":plan["status"],"registrationAllowed":False,"sourceSha256":plan["sourceSha256"],
        "configurations":[{"id":v["id"],"year":v["year"],"geometry":v["geometry"],"reviewItems":v["reviewItems"]} for v in plan["configurations"]]},indent=2))


if __name__ == "__main__":
    import sys
    if sys.argv[1:2] == ["--outline-svg"]:
        outline_cli(sys.argv[2:])
        sys.exit(0)
    if sys.argv[1:2] == ["--plan-refits"]:
        plan_refits_cli(sys.argv[2:])
        sys.exit(0)
    if sys.argv[1:2] == ["--reconstruct"]:
        reconstruct_cli(sys.argv[2:])
        sys.exit(0)
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("destination")
    parser.add_argument("--report")
    parser.add_argument("--font-dir", help="Directory containing the project fonts for static outlining")
    parser.add_argument("--schematic", help="Optional SVG companion outlined with the mapped project fonts")
    parser.add_argument("--font-map", help="Reviewed JSON object mapping additional PDF font families to installed CSS faces")
    args = parser.parse_args()
    convert(args.source, args.destination, args.report,
            json.loads(pathlib.Path(args.font_map).read_text(encoding="utf-8")) if args.font_map else None, args.schematic, args.font_dir)

