"""Restore selected source elements with their original ancestor transforms."""
import copy
import hashlib
import pathlib
import re
import xml.etree.ElementTree as ET
from functools import lru_cache

S="{http://www.w3.org/2000/svg}"
TAGS={S+t for t in ("path","rect","text","line","polygon","use","circle","ellipse","g")}
ROOT=pathlib.Path(__file__).resolve().parents[2]

@lru_cache(maxsize=32)
def source_tree(path,expected):
    p=(ROOT/path).resolve()
    if not p.is_relative_to(ROOT/"public/images"):
        raise ValueError("Invalid source path")
    data=p.read_bytes()
    if hashlib.sha256(data).hexdigest()!=expected:
        raise ValueError("Source SVG changed: "+path)
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("Unsupported source XML")
    root=ET.fromstring(data)
    used={n.get("id") for n in root.iter()}
    i=0
    for n in root.iter():
        if n.tag in TAGS and not n.get("id"):
            while "scscan"+str(i) in used:i+=1
            n.set("id","scscan"+str(i));i+=1
    return root

def extract(path,expected,ids,box,clip=False):
    return extract_tree(source_tree(path,expected),ids,box,clip)

def extract_tree(source,ids,box,clip=False):
    wanted=set(ids)
    found=set()
    def prune(n):
        if n.get("id") in wanted:
            found.update(child.get("id") for child in n.iter() if child.get("id") in wanted)
            return copy.deepcopy(n)
        children=[p for child in n if (p:=prune(child)) is not None]
        if not children:return None
        out=ET.Element(n.tag,dict(n.attrib))
        out.extend(children)
        return out
    root=ET.Element(S+"svg",{"viewBox":" ".join(map(str,box)),
                            "width":str(box[2]),"height":str(box[3])})
    # Retain inherited paint and transforms from the original root.
    attrs={k:v for k,v in source.attrib.items() if k not in
           ("width","height","viewBox","version","id","x","y")}
    group=ET.SubElement(root,S+"g",attrs)
    for child in source:
        selected=prune(child)
        if selected is not None:group.append(selected)
    if found!=wanted:
        raise ValueError("Missing source elements: "+str(wanted-found))
    # Copy referenced definitions, recursively, when the selection uses <use>.
    import re
    lookup={n.get("id"):n for n in source.iter() if n.get("id")}
    present={n.get("id") for n in root.iter() if n.get("id")}
    defs=None
    pending=list(root.iter())
    while pending:
        node=pending.pop()
        for key,value in node.attrib.items():
            refs=re.findall(r"url\(#([^)]*)\)",value)
            if key.split("}")[-1]=="href" and value.startswith("#"):refs.append(value[1:])
            for ref in refs:
                if ref in present:continue
                if ref not in lookup:raise ValueError("Missing source reference: "+ref)
                if defs is None:defs=ET.Element(S+"defs");root.insert(0,defs)
                clone=copy.deepcopy(lookup[ref]);defs.append(clone)
                # A referenced group may contain IDs already present in the crop.
                # Rename only collisions in this copy and preserve its internal links.
                new_ids={n.get("id") for n in clone.iter() if n.get("id")}
                rename={}
                reserved=present | new_ids
                for old in sorted(new_ids & present):
                    new="scs-definition-"+old
                    while new in reserved:new="scs-definition-"+new
                    rename[old]=new;reserved.add(new)
                if rename:
                    for node in clone.iter():
                        for key,value in list(node.attrib.items()):
                            if key=="id":node.set(key,rename.get(value,value))
                            elif key.split("}")[-1]=="href" and value.startswith("#"):
                                node.set(key,"#"+rename.get(value[1:],value[1:]))
                            elif "url(" in value:
                                node.set(key,re.sub(r"url\(#([^)]*)\)",
                                    lambda m:"url(#"+rename.get(m[1],m[1])+")",value))
                    new_ids={rename.get(i,i) for i in new_ids}
                present.update(new_ids);pending.extend(clone.iter())
    if clip:
        clip_id="scs-catalogue-crop"
        if clip_id in present:raise ValueError("Crop ID collision")
        if defs is None:defs=ET.Element(S+"defs");root.insert(0,defs)
        cp=ET.SubElement(defs,S+"clipPath",{"id":clip_id,"clipPathUnits":"userSpaceOnUse"})
        ET.SubElement(cp,S+"rect",dict(zip(("x","y","width","height"),map(str,box))))
        group.set("clip-path","url(#"+clip_id+")")
    return root


def extract_raw_symbol(entry, expected):
    """Layer the source shading below all seven grid outlines."""
    angle=entry.get("rotationDegrees",0)
    if "sectorElements" not in entry:
        return extract(entry["source"],expected,entry["elements"],entry["viewBox"],
                       entry.get("clip",False))
    import re
    root=ET.Element(S+"svg",{"viewBox":" ".join(map(str,entry["viewBox"])),
                            "width":str(entry["viewBox"][2]),"height":str(entry["viewBox"][3])})
    cx,cy=entry["center"]
    if len(set(entry["gridElements"]))!=7 or not entry["sectorElements"]:
        raise ValueError("Arc requires seven grid outlines and a shading element")
    for label,keys,transform in (
        ("sector",entry["sectorElements"],f"rotate({angle} {cx} {cy})" if angle else None),
        ("grid",entry["gridElements"],None)):
        part=extract(entry["source"],expected,keys,entry["viewBox"])
        ids={n.get("id"):label+"-"+n.get("id") for n in part.iter() if n.get("id")}
        for node in part.iter():
            for key,value in list(node.attrib.items()):
                if key=="id":node.set(key,ids[value])
                elif key.split("}")[-1]=="href" and value.startswith("#"):
                    node.set(key,"#"+ids[value[1:]])
                elif "url(" in value:
                    node.set(key,re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+ids[m.group(1)]+")",value))
        attrs={"data-arc-layer":label}
        if transform:attrs["transform"]=transform
        group=ET.SubElement(root,S+"g",attrs)
        group.extend(list(part))
    return root


def normalise_symbol(raw, reference, entry, reference_entry):
    """Use a single source grid and scale the source sector about its hub."""
    root=ET.Element(S+"svg",{"viewBox":" ".join(map(str,entry["viewBox"])),
                            "width":str(entry["viewBox"][2]),"height":str(entry["viewBox"][3])})
    sector=next(n for n in raw if n.get("data-arc-layer")=="sector")
    grid=next(n for n in reference if n.get("data-arc-layer")=="grid")
    cx,cy=entry["center"];gx,gy=reference_entry["center"]
    sector_group=ET.SubElement(root,S+"g",{"data-arc-layer":"sector",
        "transform":f"scale({entry['gridScale']}) translate({-cx} {-cy})"})
    sector_group.append(copy.deepcopy(sector))
    grid_group=ET.SubElement(root,S+"g",{"data-arc-layer":"grid",
        "transform":f"translate({-gx} {-gy})"})
    grid_group.append(copy.deepcopy(grid))
    return root

def extract_symbol(entry, expected, grid_reference=None, grid_expected=None):
    if "gridScale" not in entry:
        return extract_raw_symbol(entry,expected)
    if grid_reference is None or grid_expected is None:
        raise ValueError("Standardised arcs require the catalogue grid reference")
    raw_entry={**entry,"viewBox":entry["sourceViewBox"]}
    raw=extract_raw_symbol(raw_entry,expected)
    reference=extract_raw_symbol(grid_reference,grid_expected)
    return normalise_symbol(raw,reference,entry,grid_reference)
