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
def templates_module():
    spec=importlib.util.spec_from_file_location("scs_sheet_templates",pathlib.Path(__file__).with_name("sheet-templates.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def ship_inventory_module():
    spec=importlib.util.spec_from_file_location("scs_ship_inventory",pathlib.Path(__file__).with_name("ship-inventory.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def prepare_inventory(record,options,key_spec,manual_plan):
    inv=ship_inventory_module()
    raw=inv.inventory(record)
    if not isinstance(options,dict): raise ValueError("inventoryLayout must be an object")
    if options.get("enabled",True) is False: return None
    if raw is None:
        if options: raise ValueError("Inventory layout requires a full ship inventory")
        return None
    return inv.prepare(raw,options,catalogue(),weapon_records(),component_key_module(),
                       critical_link,hit_charts_module(),key_spec,manual_plan)

@lru_cache(maxsize=1)
def hit_charts_module():
    spec=importlib.util.spec_from_file_location("scs_hit_charts",pathlib.Path(__file__).with_name("hit-charts.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def placement_layout_module():
    spec=importlib.util.spec_from_file_location("scs_placement_layout",pathlib.Path(__file__).with_name("placement-layout.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=512)
def source_placement(hull,system):
    import subprocess
    script=pathlib.Path(__file__).with_name("export-placement-data.mjs")
    result=subprocess.run(["node",str(script),hull,system],cwd=ROOT,text=True,capture_output=True)
    if result.returncode: raise ValueError("Cannot read source placement: "+result.stderr.strip())
    return json.loads(result.stdout)

def placement_evidence(entry,section,arc_id,rotation,mount_info):
    if rotation is not None: rotation=placement_layout_module().num(rotation,"arc rotation",-540,540)
    if mount_info:
        if arc_id is not None and arc_id!=mount_info["arcId"]:
            raise ValueError("Placement arc differs from mount arc")
        if rotation is not None and abs(rotation-mount_info["arcRotation"])>1e-7:
            raise ValueError("Placement rotation differs from mount rotation")
        arc_id=mount_info["arcId"];rotation=mount_info["arcRotation"]
    if (section is None or arc_id is None) and entry.get("hull") and entry.get("system"):
        source=source_placement(entry["hull"],entry["system"])
        if section is None: section=source.get("section")
        if arc_id is None and source.get("arc"):
            a=source["arc"];start=a.get("start");end=a.get("end");coverage=a.get("coverageDegrees")
            matches=[e["id"] for e in catalogue().values() if e.get("kind")=="weapon-arc"
                     and start is not None and end is not None
                     and e.get("start",0)%360==start%360 and e.get("end",0)%360==end%360
                     and e.get("coverageDegrees")==coverage]
            if len(matches)==1: arc_id=matches[0]
    if section not in placement_layout_module().SECTIONS:
        raise ValueError("A forward, port, starboard, aft or primary section is required: "+entry["id"])
    arc=catalogue().get(arc_id,{})
    if arc.get("kind")!="weapon-arc":
        raise ValueError("A catalogue placement arc is required: "+entry["id"])
    arc_metadata(arc)
    rotation=placement_layout_module().num(0 if rotation is None else rotation,"arc rotation",-540,540)
    return section,arc_id,rotation

@lru_cache(maxsize=1)
def ship_sheet_module():
    spec=importlib.util.spec_from_file_location("scs_ship_sheet_data",pathlib.Path(__file__).with_name("ship-sheet-data.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def armour_module():
    spec=importlib.util.spec_from_file_location("scs_armour",pathlib.Path(__file__).with_name("armour-placement.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def weapon_mounts_module():
    spec=importlib.util.spec_from_file_location("scs_weapon_mounts",pathlib.Path(__file__).with_name("weapon-mounts.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def component_geometry_module():
    spec=importlib.util.spec_from_file_location("scs_component_geometry",pathlib.Path(__file__).with_name("component-geometry.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

@lru_cache(maxsize=1)
def component_library():
    spec=importlib.util.spec_from_file_location("scs_component_library",pathlib.Path(__file__).with_name("component-library.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.ComponentLibrary()

def structure_geometry(entry,structure):
    """Draw editable hull damage blocks for a registered structure component."""
    kind=entry.get("systemKind") or (critical_link(entry) or {}).get("systemKind")
    if entry.get("kind")!="ship-component" or kind!="structure":
        raise ValueError("Hull structure requires a structure catalogue component")
    if not isinstance(structure,dict) or structure.get("section") not in (
            "forward","port","starboard","aft","primary"):
        raise ValueError("Hull structure requires a valid section")
    spec={k:v for k,v in structure.items() if k!="section"}
    if "cellIds" not in spec:
        raise ValueError("Hull structure requires source damage cell IDs")
    spec.setdefault("outline","rectangular")
    component_geometry_module().layout(spec)
    return spec

@lru_cache(maxsize=1)
def hangar_sizing_module():
    spec=importlib.util.spec_from_file_location("scs_hangar_size", pathlib.Path(__file__).with_name("size-hangar-icon.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@lru_cache(maxsize=1)
def artwork_sizing_module():
    spec=importlib.util.spec_from_file_location("scs_artwork_size", pathlib.Path(__file__).with_name("size-component-artwork.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def artwork_dimensions(entry, size):
    x,y,w,h=rect(entry["viewBox"])
    probe=ET.Element(S+"svg", {"viewBox":f"{x} {y} {w} {h}"})
    sized=artwork_sizing_module().size_artwork(probe,size)
    return list(map(float,sized.get("viewBox").split()))


def hangar_dimensions(entry, rate, reference):
    x,y,w,h=rect(entry["viewBox"])
    # Validate rates using the same routine that transforms the artwork.
    probe=ET.Element(S+"svg", {"viewBox":f"{x} {y} {w} {h}"})
    sized=hangar_sizing_module().size_hangar(probe,rate,reference)
    return list(map(float,sized.get("viewBox").split()))


def geometry_entry(entry, item, defaults):
    """Resolve an optional custom geometry without altering the catalogue record."""
    component_library().shared.require_grid(entry["id"])
    if entry.get("sharedPart") and ("geometry" in item or "structure" in item or
                                    item.get("approvedArtwork") or defaults.get(entry["id"])):
        raise ValueError("Shared source artwork cannot be redrawn")
    if "launchRate" in item or "referenceLaunchRate" in item:
        if (entry.get("sharedComponentId")!="kind:hangar" or
            "launchRate" not in item or "referenceLaunchRate" not in item or
            "geometry" in item or "structure" in item or defaults.get(entry["id"])):
            raise ValueError("Hangar sizing requires launchRate and referenceLaunchRate on a shared hangar")
        entry={**entry,"viewBox":hangar_dimensions(entry,item["launchRate"],item["referenceLaunchRate"]),
               "_hangarRates":[item["launchRate"],item["referenceLaunchRate"]]}
    if "artworkSize" in item:
        if (entry.get("sharedPart")!="component" or "_hangarRates" in entry or
            "geometry" in item or "structure" in item or defaults.get(entry["id"])):
            raise ValueError("Artwork sizing requires a shared component without other geometry")
        entry={**entry,"viewBox":artwork_dimensions(entry,item["artworkSize"]),
               "_artworkSize":item["artworkSize"]}
    approved=item.get("approvedArtwork",False)
    if type(approved) is not bool: raise ValueError("Invalid approvedArtwork flag")
    if approved:
        if entry.get("kind")!="ship-component" or "structure" in item or "geometry" in item or entry["id"] in defaults:
            raise ValueError("Approved artwork requires an unmodified ship component")
        selected=component_library().selection(entry["id"])
        if selected["reviewStatus"]!="approved": raise ValueError("Component requires visual approval: "+entry["id"])
        return {**entry,"viewBox":selected["viewBox"],"sha256":selected["sourceSha256"],
                "_approvedArtwork":selected["selectionSha256"]},None
    if "structure" in item:
        if "geometry" in item or entry["id"] in defaults:
            raise ValueError("Choose structure or component geometry")
        spec=structure_geometry(entry,item["structure"])
    else:
        spec=item.get("geometry",defaults.get(entry["id"]))
    if spec is None or spec is False: return entry,None
    if entry.get("kind")!="ship-component":
        raise ValueError("Component geometry requires a ship component")
    return {**entry,"viewBox":component_geometry_module().dimensions(spec)},spec

@lru_cache(maxsize=1)
def component_key_module():
    spec=importlib.util.spec_from_file_location("scs_component_key",pathlib.Path(__file__).with_name("component-key.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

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
    component_library().shared.register(entries)
    custom = json.loads((CAT/"custom-artwork.json").read_text())
    if custom["version"] != 1:
        raise ValueError("Unsupported custom artwork catalogue")
    for e in custom["entries"]:
        if e["id"] in entries:
            raise ValueError("Duplicate catalogue ID: "+e["id"])
        entries[e["id"]] = e
    return entries

@lru_cache(maxsize=1)
def critical_registry():
    data=json.loads((CAT/"critical-links.json").read_text())
    if data["version"]!=1: raise ValueError("Unsupported critical link registry")
    return data

@lru_cache(maxsize=1)
def critical_overrides():
    return json.loads((CAT/"critical-component-overrides.json").read_text())

def critical_link(entry):
    """Resolve a catalogue item to the game's critical profile."""
    if entry.get("kind") not in ("ship-component","weapon-card"): return None
    registry=critical_registry()
    override=critical_overrides().get(entry["id"],{})
    kind=override.get("kind",entry.get("systemKind"))
    wid=override.get("weaponId",entry.get("weaponId"))
    if entry.get("kind")=="weapon-card" or kind=="weapon":
        table=registry["byWeapon"].get(wid,registry["byKind"]["weapon"])
    else:
        table=registry["byKind"].get(kind,registry["byKind"]["unresolved"])
    candidates=override.get("candidateWeaponIds",[])
    if candidates:
        possible={registry["byWeapon"].get(w) for w in candidates}
        if len(possible)==1 and None not in possible: table=possible.pop()
    link={"tableId":table,"status":registry["profiles"][table]["status"]}
    if candidates:
        link.update(status="conditional",candidateWeaponIds=candidates)
    if kind: link["systemKind"]=kind
    if wid: link["weaponId"]=wid
    return link

def critical_details(entry):
    link=critical_link(entry)
    if link is None: raise ValueError("Item has no component critical link")
    return {**link,"profile":critical_registry()["profiles"][link["tableId"]]}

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
    if entry.get("sharedPart"):
        if fields: raise ValueError("Shared source artwork is immutable")
        return component_library().shared.export(entry["sharedComponentId"],entry["sharedPart"])
    if entry.get("status")=="generated-from-record":
        raise ValueError("Generated weapon cards cannot be placed")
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

@lru_cache(maxsize=1)
def weapon_records():
    # Generated from the executable weapon modules by build-index.py.
    return json.loads((CAT/"weapon-records.json").read_text())

def weapon_card_for(entry, entries):
    """Resolve a component's registered weapon ID to one card."""
    wid=entry.get("weaponId")
    if not wid or wid not in weapon_records():
        raise ValueError("No mechanical weapon record for "+entry["id"])
    card=entries.get("shared-card-"+wid)
    if not card or card.get("sharedPart")!="card" or card.get("weaponId")!=wid:
        raise ValueError("No reviewed original weapon card with icon for "+wid)
    return card

def weapon_attachment(entry, entries, card_id=None):
    if entry.get("kind")!="ship-component" or entry.get("systemKind")!="weapon":
        return None
    if entry.get("weaponId") not in weapon_records():
        raise ValueError("No mechanical weapon record for "+entry["id"])
    card=entries.get(card_id) if card_id else weapon_card_for(entry,entries)
    wid=entry["weaponId"]
    if not card or card.get("kind")!="weapon-card" or card.get("weaponId")!=wid:
        raise ValueError("Invalid card reference for "+wid)
    if card["id"]!=weapon_card_for(entry,entries)["id"]:
        raise ValueError("Use the reviewed original weapon card for "+wid)
    basis=card["matchBasis"]
    return {"weaponId":wid,"weaponCardId":card["id"],"weaponCardMatchBasis":basis,
            "weaponRecord":weapon_records()[wid]}

def card_area(plan,root):
    area=plan.get("weaponCardArea")
    if area is None:
        markers=[n for n in root.iter() if n.get("data-weapon-card-area")]
        if len(markers)>1:raise ValueError("Multiple weapon card areas")
        if markers:
            values=list(map(float,markers[0].get("data-weapon-card-area").replace(","," ").split()))
            if len(values)!=4:raise ValueError("Invalid weapon card area marker")
            area=dict(zip(("x","y","width","height"),values))
            area["gap"]=float(markers[0].get("data-weapon-card-gap","4"))
        elif list(map(float,root.get("viewBox","").replace(","," ").split()))==[0,0,612,792]:
            area={"x":505.5,"y":76.8,"width":91,"height":700,"gap":4}
        else:
            raise ValueError("Specify weaponCardArea for this sheet")
    box=rect([area[k] for k in ("x","y","width","height")])
    gap=finite(area.get("gap",4))
    if gap<0:raise ValueError("Weapon card gap cannot be negative")
    return box,gap

def existing_weapon_cards(root,base,plan,entries):
    """Identify tagged cards and exact indexed source sheets."""
    present={};boxes=[]
    for item in plan.get("existingWeaponCards",[]):
        if not isinstance(item,dict) or item.get("weaponId") not in weapon_records():
            raise ValueError("existingWeaponCards requires a registered weaponId and box")
        wid=item["weaponId"]
        card_id=item.get("cardId") or weapon_card_for({"id":wid,"weaponId":wid},entries)["id"]
        if entries.get(card_id,{}).get("weaponId")!=wid:
            raise ValueError("Invalid existing weapon card ID: "+card_id)
        present[wid]=card_id;boxes.append(rect(item["box"]))
    for n in root.iter():
        if n.get("data-catalogue-kind")!="weapon-card":
            key=n.get("data-catalogue-id")
            if not key or entries.get(key,{}).get("kind")!="weapon-card":continue
        card=entries.get(n.get("data-catalogue-id"),{})
        wid=n.get("data-weapon-id") or card.get("weaponId")
        if wid:
            card_id=card.get("id") or weapon_card_for({"id":wid,"weaponId":wid},entries)["id"]
            present[wid]=card_id
        if n.get("data-catalogue-box"):
            boxes.append(rect(list(map(float,n.get("data-catalogue-box").split()))))
        elif card and n in list(root):
            # Older composer output uses a translated catalogue fragment.
            m=re.fullmatch(r"translate\(([-+0-9.eE]+)[ ,]+([-+0-9.eE]+)\)",n.get("transform",""))
            if m:
                vx,vy,w,h=rect(card["viewBox"])
                boxes.append((float(m[1])+vx,float(m[2])+vy,w,h))
    if base is not None:
        digest=hashlib.sha256(pathlib.Path(base).read_bytes()).hexdigest()
        sources={p for p,h in source_index()["sources"].items() if h==digest}
        for card in source_index()["entries"]:
            if card["kind"]=="weapon-card" and card["source"] in sources:
                boxes.append(rect(card["viewBox"]))
                if card.get("weaponId"):present[card["weaponId"]]=card["id"]
    return present,boxes

def next_card_position(card,area,gap,occupied):
    ax,ay,aw,ah=area
    _,_,w,h=rect(card["viewBox"])
    if w>aw:raise ValueError("Weapon card exceeds area width: "+card["id"])
    y=ay
    while y+h<=ay+ah:
        box=(ax,y,w,h)
        blockers=[r for r in occupied if
            ax<r[0]+r[2] and r[0]<ax+w and
            y-gap<r[1]+r[3]-1e-8 and r[1]<y+h+gap-1e-8]
        if not blockers:return {"id":card["id"],"x":ax,"y":y}
        y=max(r[1]+r[3]+gap for r in blockers)
    raise ValueError("No room for weapon card: "+card["id"])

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

def prefix_source(source,prefix,used_ids):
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

def place(parent, entry, item, index, used_ids, weapon_card_id=None, geometry=None, assembly=None, mount_spec=None):
    x,y = finite(item["x"]),finite(item["y"])
    vx,vy,w,h = rect(entry["viewBox"])
    if entry.get("_approvedArtwork"):
        if assembly is not None or geometry is not None or item.get("fields"):
            raise ValueError("Approved artwork cannot be reconstructed or edited")
        source=component_library().export(entry["id"])
    elif assembly is not None:
        if item.get("fields"): raise ValueError("Mount assembly does not accept SVG fields")
        source=assembly
    elif geometry is not None:
        if item.get("fields"): raise ValueError("Generated component geometry does not accept SVG fields")
        source=ET.Element(S+"svg")
        source.append(component_geometry_module().render(geometry))
    else:
        source = fragment(entry,item.get("fields"))
    if entry.get("_artworkSize"):
        source=artwork_sizing_module().size_artwork(source,entry["_artworkSize"])
    if entry.get("_hangarRates"):
        source=hangar_sizing_module().size_hangar(source,*entry["_hangarRates"])
    if entry.get("sharedComponentId"):
        component_library().check_vectors(source)
    prefix_source(source,f"scscat-{index}-",used_ids)
    group = ET.SubElement(parent,S+"g",{
        "transform":f"translate({x-vx:.15g} {y-vy:.15g})",
        "data-catalogue-id":entry["id"],"data-catalogue-kind":entry["kind"],
        "data-catalogue-index":str(index),
        "data-catalogue-box":f"{x:.15g} {y:.15g} {w:.15g} {h:.15g}","data-catalogue-sha256":entry.get("sha256") or source_index()["sources"][entry["source"]]})
    if entry.get("sharedComponentId"):
        group.set("data-shared-component-id",entry["sharedComponentId"])
    if entry.get("_artworkSize"):
        group.set("data-artwork-size",json.dumps(entry["_artworkSize"],sort_keys=True,separators=(",",":")))
    if entry.get("_hangarRates"):
        group.set("data-hangar-rates",json.dumps(entry["_hangarRates"],separators=(",",":")))
    if entry.get("_approvedArtwork"):
        group.set("data-approved-artwork",entry["_approvedArtwork"])
    if item.get("_autoPlaced"): group.set("data-auto-placement","1")
    if "armourClean" in item:
        if type(item["armourClean"]) is not bool or entry["kind"]!="ship-component":
            raise ValueError("armourClean requires a boolean on a ship component")
        if item["armourClean"]: group.set("data-armour-clean","true")
    if geometry is not None:
        group.set("data-component-geometry",component_geometry_module().metadata(geometry))
    if "structure" in item:
        group.set("data-hull-structure",json.dumps(item["structure"],sort_keys=True,separators=(",",":")))
    if mount_spec is not None:
        group.set("data-mount-assembly",weapon_mounts_module().metadata(mount_spec))
        group.set("data-mount-instance",str(index))
    critical=critical_link(entry)
    if critical:
        group.set("data-critical-table-id",critical["tableId"])
        group.set("data-critical-status",critical["status"])
        if critical.get("weaponId"): group.set("data-critical-weapon-id",critical["weaponId"])
        if critical.get("candidateWeaponIds"):
            group.set("data-critical-weapon-candidates",json.dumps(critical["candidateWeaponIds"],separators=(",",":")))
    attachment=weapon_attachment(entry,catalogue(),weapon_card_id)
    if attachment:
        group.attrib.update({"data-weapon-id":attachment["weaponId"],
            "data-weapon-card-id":attachment["weaponCardId"],
            "data-weapon-card-match-basis":attachment["weaponCardMatchBasis"],
            "data-weapon-record":json.dumps(attachment["weaponRecord"],ensure_ascii=False,separators=(",",":"))})
    elif entry.get("kind")=="weapon-card" and entry.get("weaponId"):
        group.set("data-weapon-id",entry["weaponId"])
        group.set("data-weapon-card-id",entry["id"])
    if entry.get("kind")=="weapon-arc":
        arc=arc_metadata(entry)
        group.attrib.update({"data-arc-start":str(arc["start"]),
            "data-arc-end":str(arc["end"]),
            "data-arc-coverage-degrees":str(arc["coverageDegrees"]),
            "data-arc-bearing-reference":"bow-clockwise",
            "data-arc-verified":"false"})
    group.extend(list(source))
    return x,y,w,h

def mount_base(entry, geometry, spec):
    if entry.get("sharedPart"):
        if geometry is not None or "artwork" in spec:
            raise ValueError("Shared mounts require their original component vectors")
        return entry,None
    if geometry is not None:
        if "artwork" in spec: raise ValueError("Choose generated geometry or source mount artwork")
        return geometry_entry(entry,{"geometry":geometry},{})[0],None
    registry=json.loads((CAT/"mount-artwork.json").read_text())
    if registry["version"]!=1: raise ValueError("Unsupported mount artwork registry")
    art=spec.get("artwork",registry["mounts"].get(entry["id"]))
    if art is None:
        raise ValueError("Mount needs clean artwork selection or generated geometry: "+entry["id"])
    if not isinstance(art,dict) or set(art)!={"elements","box"}:
        raise ValueError("Invalid mount artwork selection")
    ids=art["elements"]
    if not isinstance(ids,list) or not ids or len(set(ids))!=len(ids) or not set(ids)<=set(entry.get("elements",[])):
        raise ValueError("Mount artwork elements must be selected from the catalogue component")
    box=rect(art["box"])
    if not templates_module().contains(rect(entry["viewBox"]),box):
        raise ValueError("Mount artwork box outside catalogue component")
    return {**entry,"viewBox":list(box)},art

def mount_entry(entry, geometry, spec):
    if spec is None: return entry,None
    base,_=mount_base(entry,geometry,spec)
    wm=weapon_mounts_module()
    info=wm.layout(spec,base["viewBox"],catalogue(),arc_metadata,templates_module().text_width)
    _,_,w,h=info["bounds"]
    return {**entry,"viewBox":[0,0,w,h]},info

def mount_artwork(original, geometry, spec, info):
    base_entry,selection=mount_base(original,geometry,spec)
    if original.get("sharedPart"):
        base=fragment(original)
    elif geometry is not None:
        base=ET.Element(S+"svg")
        base.append(component_geometry_module().render(geometry))
    else:
        source=original["source"]
        base=artwork_module().extract(source,source_index()["sources"][source],
            selection["elements"],selection["box"],clip=True)
    arc=fragment(catalogue()[spec["arcId"]])
    return weapon_mounts_module().render(spec,base,base_entry["viewBox"],
        arc,info,lambda src,prefix:prefix_source(src,prefix,set()))

def armour_targets(root):
    targets={}
    for n in root.iter():
        if n.get("data-catalogue-kind")!="ship-component": continue
        index=n.get("data-catalogue-index")
        if index is None or not re.fullmatch(r"[0-9]+",index) or int(index) in targets:
            raise ValueError("Invalid armour component index")
        # Imported fragments may already contain printed armour markers.
        clean=(n.get("data-component-geometry") is not None or
               n.get("data-mount-assembly") is not None or n.get("data-armour-clean")=="true")
        targets[int(index)]=(rect(list(map(float,n.get("data-catalogue-box","").split()))),clean)
    return targets

def compose(plan, base=None, template=None):
    entries = catalogue()
    # Older plans named curated Battlewagon cards by weapon ID. Resolve those
    # references before calculating occupied space, without editing the plan.
    placements=[]
    for item in plan.get("placements",[]):
        e=entries.get(item.get("id"),{})
        if e.get("kind")=="weapon-card" and e.get("id")==e.get("weaponId") and not item.get("fields"):
            item={**item,"id":weapon_card_for(e,entries)["id"]}
        placements.append(item)
    plan={**plan,"placements":placements}
    for item in plan.get("placements",[]):
        component_library().shared.require_grid(item.get("id"))
        if item.get("approvedArtwork") is True and item.get("id") in entries:
            geometry_entry(entries[item["id"]],item,plan.get("componentGeometry",{}))
    selected=template or plan.get("template")
    shared_ids={i["id"] for i in plan.get("placements",[])
                if entries.get(i.get("id"),{}).get("sharedPart")=="component"}
    if shared_ids and not plan.get("autoWeaponCards",True) and any(
            entries[i]["systemKind"]=="weapon" for i in shared_ids):
        raise ValueError("Shared weapon placements require automatic cards")
    if template and plan.get("template") and template!=plan["template"]:
        raise ValueError("Conflicting sheet templates")
    if selected and base:
        raise ValueError("Choose a template or a base SVG")
    if plan.get("templateFields") and not selected:
        raise ValueError("Template fields require a template")
    layout=None
    sheet_data=None
    inventory_data=None
    if not isinstance(plan.get("templateFields",{}),dict): raise ValueError("Template fields must be an object")
    fields=dict(plan.get("templateFields",{}))
    if "sensorPanel" in plan and "shipData" not in plan:
        raise ValueError("sensorPanel requires shipData")
    if "inventoryLayout" in plan and "shipData" not in plan:
        raise ValueError("inventoryLayout requires shipData")
    if "shipData" in plan:
        if not selected: raise ValueError("Ship data requires a supported sheet template")
        manifest=templates_module().manifest(selected)
        if "sensorPanelLayout" not in manifest: raise ValueError("Template does not support ship data")
        ss=ship_sheet_module()
        record=ss.record_from_spec(plan["shipData"])
        sheet_options={k:plan["shipData"][k] for k in ("fieldOverrides","movementBasis") if k in plan["shipData"]}
        sheet_data=ss.snapshot(record,sheet_options,plan.get("sensorPanel") or {},manifest["slots"])
        inventory_data=prepare_inventory(record,plan.get("inventoryLayout",{}),
                                         plan.get("componentKey"),plan.get("hitChartPlan"))
        for key,value in sheet_data["fields"].items():
            if key in fields and fields[key]!=value:
                raise ValueError("Conflicting ship data field: "+key+"; use shipData.fieldOverrides")
            fields[key]=value
    if selected:
        root,layout=templates_module().fill(selected,fields,plan.get("allowIncompleteTemplate",False))
    elif base is None:
        root = ET.Element(S+"svg",{"viewBox":"0 0 612 792","width":"612","height":"792"})
    else:
        root = parse_svg(base)
    if sheet_data is not None:
        root.set("data-ship-sheet-version","1")
        ship_sheet_module().render(root,sheet_data,layout,templates_module().text_width)
    chart_plan=inventory_data["hitPlan"] if inventory_data else plan.get("hitChartPlan")
    if inventory_data:
        if not layout or "componentKeyLayout" not in layout: raise ValueError("Inventory requires a component key layout")
        root.set("data-ship-inventory-version","1")
        if any(re.fullmatch(r"(forward|side|aft|primary)Hits[0-9]+",k) for k in fields):
            raise ValueError("Manual hit fields require inventoryLayout.enabled=false")
        meta=ET.SubElement(root,S+"metadata",{"data-ship-inventory":"1"})
        meta.text=json.dumps({"inventory":inventory_data["inventory"],"options":inventory_data["options"],
                              "keySpec":inventory_data["keySpec"],"manualHitPlan":plan.get("hitChartPlan")},
                             sort_keys=True,separators=(",",":"),ensure_ascii=False)
    if chart_plan is not None:
        if not layout or "hitChartLayout" not in layout:
            raise ValueError("Generated hit charts require a supported sheet template")
        if any(re.fullmatch(r"(forward|side|aft|primary)Hits[0-9]+",k) for k in plan.get("templateFields",{})):
            raise ValueError("Choose generated hit charts or manual chart fields")
        hc=hit_charts_module()
        result=hc.generate(chart_plan)
        bottom=hc.render(root,result,layout["hitChartLayout"],templates_module().text_width)
        layout["regions"]["hitCharts"]["bounds"][3]=bottom-layout["regions"]["hitCharts"]["bounds"][1]
    if "componentKey" in plan and (not layout or "componentKeyLayout" not in layout):
        raise ValueError("Component keys require a supported sheet template")
    if layout and "componentKeyLayout" in layout:
        ck=component_key_module()
        items=inventory_data["key"] if inventory_data else ck.resolve(plan,entries,critical_link,weapon_records())
        if shared_ids and not shared_ids.issubset({entries[i["catalogueId"]].get("sharedComponentId")
                                                   for i in items or []}):
            raise ValueError("Missing shared component key row")
        root.set("data-component-key-version","0" if items is None else "1")
        if items is not None:
            bottom=ck.render(root,items,layout,entries,artwork_module(),fragment,templates_module().text_width,
                         component_library())
            layout["regions"]["legend"]["bounds"][3]=bottom-layout["regions"]["legend"]["bounds"][1]
    viewport = rect(list(map(float,root.get("viewBox","").replace(","," ").split())))
    used_ids = {n.get("id") for n in root.iter() if n.get("id")}
    occupied = [rect(r) for r in plan.get("occupied",[])]
    if layout:
        occupied.extend(rect(r["bounds"]) for r in layout["regions"].values() if r.get("protected"))
        occupied.extend(rect(r) for r in layout.get("reserved",[]))
    present,existing_boxes=existing_weapon_cards(root,base,plan,entries)
    occupied.extend(existing_boxes)
    geometry_defaults=plan.get("componentGeometry",{})
    if not isinstance(geometry_defaults,dict):
        raise ValueError("Expected componentGeometry catalogue ID mapping")
    for cid,spec in geometry_defaults.items():
        if cid not in entries or entries[cid].get("kind")!="ship-component":
            raise ValueError("Invalid componentGeometry catalogue ID: "+str(cid))
        if spec is not False: component_geometry_module().layout(spec)
    wm=weapon_mounts_module()
    mounts=wm.resolve(plan.get("placements",[]),entries,plan.get("weaponMountAssembly"))
    pl=placement_layout_module()
    placement_config=None; placement_records=[]; manual_boxes=[]
    if "placementLayout" in plan:
        if not layout: raise ValueError("Placement layout requires a supported sheet template")
        region_bounds={k:rect(layout["regions"][k]["bounds"]) for k in ("shipDiagram","upperDiagram")}
        placement_config=pl.config(plan["placementLayout"],region_bounds)
        for cid,assignment in placement_config["assignments"].items():
            e=entries.get(cid,{})
            if e.get("kind")!="ship-component" or e.get("systemKind")!="weapon":
                raise ValueError("Invalid placement assignment: "+str(cid))
            if "section" in assignment and assignment["section"] not in pl.SECTIONS:
                raise ValueError("Invalid placement section: "+str(cid))
            if "arcId" in assignment:
                arc_metadata(entries.get(assignment["arcId"],{}))
        # Reserve explicit coordinates before allocating any automatic positions.
        for i,item in enumerate(plan.get("placements",[])):
            if ("x" in item)!=("y" in item): raise ValueError("Specify both x and y")
            if "x" not in item: continue
            if item.get("autoPlace") is True: raise ValueError("Choose explicit coordinates or autoPlace")
            e=entries.get(item.get("id"))
            if not e: raise ValueError("Unknown catalogue ID: "+str(item.get("id")))
            e,g=geometry_entry(e,item,geometry_defaults)
            e,_=mount_entry(e,g,mounts.get(i))
            manual_boxes.append((finite(item["x"]),finite(item["y"]),*rect(e["viewBox"])[2:]))
    elif any(p.get("autoPlace") for p in plan.get("placements",[])):
        raise ValueError("autoPlace requires placementLayout")
    required={}
    bindings=dict(present)
    # Honour explicitly placed cards even when they occur after their mounts.
    for item in plan.get("placements",[]):
        card=entries.get(item.get("id"),{})
        if card.get("kind")=="weapon-card" and card.get("weaponId"):
            bindings.setdefault(card["weaponId"],card["id"])
    def insert(item,index):
        original=entries[item["id"]]
        entry,geometry=geometry_entry(original,item,geometry_defaults)
        mount_spec=mounts.get(index)
        entry,info=mount_entry(entry,geometry,mount_spec)
        assembly=mount_artwork(original,geometry,mount_spec,info) if info else None
        x,y=finite(item["x"]),finite(item["y"])
        _,_,w,h=rect(entry["viewBox"])
        box=(x,y,w,h)
        X,Y,W,H=viewport
        if x<X or y<Y or x+w>X+W or y+h>Y+H:
            raise ValueError("Placement outside sheet: "+entry["id"])
        if layout:
            cards=rect(layout["regions"]["weaponCards"]["bounds"])
            if entry["kind"]=="weapon-card" and not templates_module().contains(cards,box):
                raise ValueError("Weapon card outside template card area: "+entry["id"])
            if entry["kind"]!="weapon-card" and overlaps(box,cards):
                raise ValueError("Only weapon cards may occupy the card area: "+entry["id"])
        if any(overlaps(box,r) for r in occupied):
            raise ValueError("Placement overlaps a reserved area: "+entry["id"])
        place(root,entry,item,index,used_ids,
              bindings.get(entry.get("weaponId")) if entry.get("systemKind")=="weapon" else None,
              geometry=geometry,assembly=assembly,mount_spec=mount_spec)
        occupied.append(box)
    structure_cells=set()
    for i,item in enumerate(plan.get("placements",[])):
        if item.get("id") not in entries:
            raise ValueError("Unknown catalogue ID: " + str(item.get("id")))
        entry=entries[item["id"]]
        placement_entry,geometry=geometry_entry(entry,item,geometry_defaults)
        if "structure" in item:
            cells=set(item["structure"]["cellIds"])
            if cells & structure_cells: raise ValueError("Duplicate hull structure cell ID")
            structure_cells.update(cells)
        mount_spec=mounts.get(i)
        auto=(placement_config is not None and placement_config["enabled"] and
              entry.get("systemKind")=="weapon" and "x" not in item and
              item.get("region",placement_config["region"])==placement_config["region"] and item.get("autoPlace",True))
        if "autoPlace" in item and type(item["autoPlace"]) is not bool:
            raise ValueError("Invalid autoPlace flag")
        if item.get("autoPlace") and not auto:
            raise ValueError("autoPlace requires an enabled placement layout and an unpositioned weapon")
        if mount_spec is not None and "arcId" not in mount_spec and placement_config:
            assignment=placement_config["assignments"].get(entry["id"],{})
            section,aid,_=placement_evidence(entry,item.get("section",assignment.get("section")),
                item.get("placementArc",assignment.get("arcId")),item.get("placementArcRotation"),None)
            mount_spec["arcId"]=aid
        placement_entry,info=mount_entry(placement_entry,geometry,mount_spec)
        if auto:
            assignment=placement_config["assignments"].get(entry["id"],{})
            section,aid,rotation=placement_evidence(entry,item.get("section",assignment.get("section")),
                item.get("placementArc",assignment.get("arcId")),item.get("placementArcRotation"),info)
            guide=pl.guide(placement_config,section,arc_metadata(entries[aid]),rotation)
            _,_,w,h=rect(placement_entry["viewBox"])
            anchor=pl.pair(item.get("placementAnchor",[w/2,h/2]),"anchor")
            box=pl.choose(placement_config,guide,(w,h),anchor,occupied+manual_boxes)
            item={**item,"x":box[0],"y":box[1],"_autoPlaced":True}
            placement_records.append({"index":i,"section":section,"arcId":aid,"rotation":rotation,
                                      "anchor":list(anchor),"box":list(box)})
        elif "region" in item:
            if not layout: raise ValueError("Named regions require a template")
            item=templates_module().locate(item,placement_entry,layout,occupied)
        if entry["kind"]=="weapon-card" and entry.get("weaponId"):
            if entry["weaponId"] in present:continue
            present[entry["weaponId"]]=entry["id"]
        if entry.get("kind")=="ship-component" and entry.get("systemKind")=="weapon":
            wid=entry.get("weaponId")
            card=entries[bindings[wid]] if wid in bindings else weapon_card_for(entry,entries)
            bindings.setdefault(wid,card["id"])
            required.setdefault(wid,card)
        insert(item,i)
    if plan.get("autoWeaponCards",True):
        missing=[(wid,card) for wid,card in required.items() if wid not in present]
        if missing:
            area,gap=card_area(plan,root)
            X,Y,W,H=viewport
            ax,ay,aw,ah=area
            if ax<X or ay<Y or ax+aw>X+W or ay+ah>Y+H:
                raise ValueError("Weapon card area outside sheet")
            for j,(wid,card) in enumerate(missing):
                item=next_card_position(card,area,gap,occupied)
                insert(item,len(plan.get("placements",[]))+j)
                present[wid]=card["id"]
    if placement_config is not None and placement_records:
        root.set("data-placement-layout-version","1")
        pl.draw(root,placement_config,placement_records,entries,arc_metadata,plan.get("occupied",[]))
    if "armourPlan" in plan:
        if not layout: raise ValueError("Armour placement requires a supported sheet template")
        targets=armour_targets(root)
        root.set("data-armour-version","1")
        blocked=occupied+[rect(layout["regions"]["weaponCards"]["bounds"])]
        areas=[rect(layout["regions"][k]["bounds"]) for k in ("shipDiagram","upperDiagram")]
        armour_module().render(root,plan["armourPlan"],viewport,blocked,targets,
                               templates_module().text_width,plan.get("occupied",[]),areas)
    return root


def validate_shared_source(node,entry):
    if node.get("data-catalogue-sha256")!=entry["sha256"]:
        raise ValueError("Shared artwork source digest differs")
    if entry["sharedPart"]=="card" and (node.get("data-weapon-id")!=entry["weaponId"] or
                                        node.get("data-weapon-card-id")!=entry["id"]):
        raise ValueError("Shared card identity differs")
    index=node.get("data-catalogue-index","")
    if not re.fullmatch(r"[0-9]+",index): raise ValueError("Invalid shared artwork index")
    if node.get("data-mount-assembly") is not None:
        if entry["sharedPart"]!="component" or node.get("data-mount-instance")!=index:
            raise ValueError("Invalid shared mount")
        return  # The mount validator rebuilds the full assembly from this source.
    expected=fragment(entry)
    size=node.get("data-artwork-size")
    if size is not None:
        if entry["sharedPart"]!="component":
            raise ValueError("Only shared components support artwork sizing")
        size=json.loads(size)
        expected=artwork_sizing_module().size_artwork(expected,size)
        entry={**entry,"viewBox":list(map(float,expected.get("viewBox").split()))}
    rates=node.get("data-hangar-rates")
    if rates is not None:
        if entry.get("sharedComponentId")!="kind:hangar":
            raise ValueError("Only hangars support launch-rate sizing")
        rates=json.loads(rates)
        if not isinstance(rates,list) or len(rates)!=2:
            raise ValueError("Invalid hangar rates")
        expected=hangar_sizing_module().size_hangar(expected,*rates)
        entry={**entry,"viewBox":list(map(float,expected.get("viewBox").split()))}
    prefix_source(expected,"scscat-"+index+"-",set())
    if [ET.tostring(c) for c in expected]!=[ET.tostring(c) for c in node]:
        raise ValueError("Shared vector artwork differs from source")
    x,y,w,h=rect(list(map(float,node.get("data-catalogue-box","").split())))
    vx,vy,ew,eh=rect(entry["viewBox"])
    if abs(w-ew)>1e-6 or abs(h-eh)>1e-6 or node.get("transform")!=f"translate({x-vx:.15g} {y-vy:.15g})":
        raise ValueError("Shared artwork placement differs")


def validate_template_sheet(root):
    """Check the recorded placement boxes on a composed template sheet."""
    tm=templates_module()
    name=root.get("data-template-id")
    if not name: raise ValueError("SVG has no sheet template ID")
    m=tm.manifest(name)
    tm.shell(m)
    if root.get("data-template-version")!=str(m["version"]):
        raise ValueError("Template version mismatch")
    viewport=rect(list(map(float,root.get("viewBox","").split())))
    if viewport!=rect(m["page"]): raise ValueError("Template page mismatch")
    slots={n.get("data-slot"):n for n in root.iter() if n.get("data-slot")}
    if set(slots)!=set(m["slots"]): raise ValueError("Template slots missing")
    missing=[]
    for key,slot in m["slots"].items():
        node=slots[key]
        value="".join(node.itertext())
        if slot.get("required") and value==slot.get("prefix",""):
            missing.append(key)
        if "table" in slot:
            for span in node:
                if span.get("data-column") is not None and tm.text_width(span.text or "",node.get("font-family"),float(node.get("font-size")))>slot["table"]["cellWidth"]-1:
                    raise ValueError("Table cell exceeds its allotted width: "+key)
            continue
        if tm.text_width(value,node.get("font-family"),float(node.get("font-size"))) > slot["maxWidth"]+1e-6:
            raise ValueError("Template field exceeds its allotted width: "+key)
    if missing: raise ValueError("Incomplete template fields: "+", ".join(missing))
    ids=[n.get("id") for n in root.iter() if n.get("id")]
    if len(ids)!=len(set(ids)): raise ValueError("Duplicate SVG IDs")
    generated=[n for n in root.iter() if n.get("data-generated-hit-charts")]
    metadata=[n for n in root.iter() if n.get("data-hit-chart-data")]
    if len(generated)!=len(metadata) or len(generated)>1: raise ValueError("Invalid generated chart metadata")
    if generated:
        if "hitChartLayout" not in m: raise ValueError("Template does not support generated charts")
        hc=hit_charts_module()
        result=json.loads(metadata[0].text or "")
        exact=hc.generate({"labels":result["labels"],"charts":{
            k:{"rows":v} for k,v in result["hitCharts"].items()}})
        expected=tm.shell(m)
        bottom=hc.render(expected,exact,m["hitChartLayout"],tm.text_width)
        expected_group=next(n for n in expected.iter() if n.get("data-generated-hit-charts"))
        if ET.tostring(expected_group)!=ET.tostring(generated[0]):
            raise ValueError("Generated hit-chart artwork differs from its data")
        for key in m["hitChartLayout"]["frameElements"]:
            actual=next((n for n in root.iter() if n.get("id")==key),None)
            expected_frame=next(n for n in expected.iter() if n.get("id")==key)
            if actual is None or actual.get("d")!=expected_frame.get("d"):
                raise ValueError("Generated hit-chart frame differs from its data")
        m["regions"]["hitCharts"]["bounds"][3]=bottom-m["regions"]["hitCharts"]["bounds"][1]
    inventory_meta=[n for n in root.iter() if n.get("data-ship-inventory")]
    if root.get("data-ship-inventory-version") not in (None,"1") or len(inventory_meta)!=(1 if root.get("data-ship-inventory-version")=="1" else 0):
        raise ValueError("Invalid ship inventory metadata")
    inventory_data=None
    if inventory_meta:
        data=json.loads(inventory_meta[0].text or "")
        inventory_data=ship_inventory_module().prepare(data["inventory"],data["options"],catalogue(),weapon_records(),
            component_key_module(),critical_link,hit_charts_module(),data["keySpec"],data["manualHitPlan"])
        expected_plan=inventory_data["hitPlan"]
        if expected_plan is not None:
            chart_metadata=[n for n in root.iter() if n.get("data-hit-chart-data")]
            if len(chart_metadata)!=1 or json.loads(chart_metadata[0].text or "")!=hit_charts_module().generate(expected_plan):
                raise ValueError("Hit charts differ from ship inventory")
    keys=[n for n in root.iter() if n.get("data-generated-component-key")]
    version=root.get("data-component-key-version")
    if version not in (None,"0","1") or len(keys)!=(1 if version=="1" else 0):
        raise ValueError("Invalid component key metadata")
    if inventory_data and not keys: raise ValueError("Ship inventory requires a complete component key")
    if keys:
        if "componentKeyLayout" not in m: raise ValueError("Template does not support component keys")
        metadata=[n for n in keys[0].iter() if n.get("data-component-key-data")]
        if len(metadata)!=1: raise ValueError("Missing component key data")
        items=json.loads(metadata[0].text or "")
        if not isinstance(items,list): raise ValueError("Invalid component key data")
        # Resolve the recorded catalogue IDs and overrides again to verify identities.
        spec={"items":[i["catalogueId"] for i in items],
              "labels":{i["catalogueId"]:i["label"] for i in items},
              "icons":{i["catalogueId"]:i["icon"] for i in items}}
        ck=component_key_module()
        approved_placements=[{"id":n.get("data-catalogue-id"),"approvedArtwork":True}
                             for n in root.iter() if n.get("data-approved-artwork")]
        resolved=inventory_data["key"] if inventory_data else ck.resolve({"componentKey":spec,"placements":approved_placements},catalogue(),critical_link,weapon_records())
        if resolved!=items: raise ValueError("Component key identities differ from catalogue")
        expected=tm.shell(m)
        bottom=ck.render(expected,resolved,m,catalogue(),artwork_module(),fragment,tm.text_width,
                         component_library())
        expected_group=next(n for n in expected.iter() if n.get("data-generated-component-key"))
        if ET.tostring(expected_group)!=ET.tostring(keys[0]):
            raise ValueError("Component key artwork differs from its data")
        for fid in m["componentKeyLayout"]["frameElements"]:
            actual=next((n for n in root.iter() if n.get("id")==fid),None)
            frame=next(n for n in expected.iter() if n.get("id")==fid)
            if actual is None or actual.get("d")!=frame.get("d"):
                raise ValueError("Component key frame differs from its data")
        m["regions"]["legend"]["bounds"][3]=bottom-m["regions"]["legend"]["bounds"][1]
    shared_keys={i["icon"] for i in items} if keys else set()
    occupied=[rect(r["bounds"]) for r in m["regions"].values() if r.get("protected")]
    occupied.extend(rect(r) for r in m.get("reserved",[]))
    card_area_box=rect(m["regions"]["weaponCards"]["bounds"])
    cards={}
    mount_numbers=set()
    structure_cells=set()
    for n in root.iter():
        if not n.get("data-catalogue-id"): continue
        entry=catalogue().get(n.get("data-catalogue-id"))
        if not entry or entry["kind"]!=n.get("data-catalogue-kind"):
            raise ValueError("Unknown catalogue entry or kind")
        component_library().shared.require_grid(entry["id"])
        if n.get("data-shared-component-id")!=entry.get("sharedComponentId"):
            raise ValueError("Shared component identity differs from catalogue")
        if entry.get("sharedPart"):
            if entry["sharedPart"]=="component" and entry["id"] not in shared_keys:
                raise ValueError("Missing shared component key row")
            validate_shared_source(n,entry)
        if entry.get("systemKind")=="weapon" and entry["kind"]=="ship-component":
            attachment=weapon_attachment(entry,catalogue())
            if (n.get("data-weapon-id")!=attachment["weaponId"] or
                n.get("data-weapon-card-id")!=attachment["weaponCardId"] or
                n.get("data-weapon-card-match-basis")!=attachment["weaponCardMatchBasis"] or
                json.loads(n.get("data-weapon-record") or "null")!=attachment["weaponRecord"]):
                raise ValueError("Shared weapon record or card differs")
        link=critical_link(entry)
        candidates=json.dumps(link["candidateWeaponIds"],separators=(",",":")) if link and link.get("candidateWeaponIds") else None
        if link and (n.get("data-critical-table-id")!=link["tableId"] or
                     n.get("data-critical-status")!=link["status"] or
                     n.get("data-critical-weapon-id")!=link.get("weaponId") or
                     n.get("data-critical-weapon-candidates")!=candidates):
            raise ValueError("Component critical link mismatch: "+n.get("data-catalogue-id"))
        mount_data=n.get("data-mount-assembly")
        mount_groups=[c for c in n.iter() if c.get("data-generated-mount-assembly")]
        if mount_data is not None or mount_groups:
            if not entry or entry.get("systemKind")!="weapon" or mount_data is None or len(mount_groups)!=1:
                raise ValueError("Invalid mount assembly metadata")
            spec=json.loads(mount_data)
            geom=json.loads(n.get("data-component-geometry")) if n.get("data-component-geometry") else None
            _,info=mount_entry(entry,geom,spec)
            if info["number"] in mount_numbers: raise ValueError("Duplicate weapon mount number")
            mount_numbers.add(info["number"])
            attachment=weapon_attachment(entry,catalogue(),n.get("data-weapon-card-id"))
            if (not attachment or n.get("data-weapon-id")!=attachment["weaponId"] or
                json.loads(n.get("data-weapon-record") or "null")!=attachment["weaponRecord"]):
                raise ValueError("Generated mount weapon record differs")
            expected=mount_artwork(entry,geom,spec,info)
            instance=n.get("data-mount-instance","")
            if not re.fullmatch(r"[0-9]+",instance): raise ValueError("Invalid mount instance")
            prefix_source(expected,"scscat-"+instance+"-",set())
            expected_group=next(c for c in expected.iter() if c.get("data-generated-mount-assembly"))
            if ET.tostring(expected_group)!=ET.tostring(mount_groups[0]):
                raise ValueError("Generated mount assembly differs from its data")
            box=rect(list(map(float,n.get("data-catalogue-box","").split())))
            if any(abs(a-b)>1e-6 for a,b in zip(box[2:],info["bounds"][2:])):
                raise ValueError("Generated mount assembly bounds differ")
            if n.get("transform")!=f"translate({box[0]:.15g} {box[1]:.15g})":
                raise ValueError("Generated mount assembly position differs")
        approved=n.get("data-approved-artwork")
        if approved is not None:
            if not entry or entry.get("kind")!="ship-component":
                raise ValueError("Invalid approved artwork component")
            selected=component_library().selection(entry["id"])
            if selected["reviewStatus"]!="approved" or selected["selectionSha256"]!=approved:
                raise ValueError("Approved artwork selection differs")
            expected=component_library().export(entry["id"])
            instance=n.get("data-catalogue-index","")
            if not re.fullmatch(r"[0-9]+",instance): raise ValueError("Invalid approved artwork index")
            prefix_source(expected,"scscat-"+instance+"-",set())
            if [ET.tostring(c) for c in expected]!=[ET.tostring(c) for c in n]:
                raise ValueError("Approved vector artwork differs from source")
            box=rect(list(map(float,n.get("data-catalogue-box","").split())))
            if any(abs(a-b)>1e-6 for a,b in zip(box[2:],selected["viewBox"][2:])):
                raise ValueError("Approved artwork bounds differ")
        structure=n.get("data-hull-structure")
        if structure is not None:
            if not entry: raise ValueError("Unknown hull structure component")
            structure_data=json.loads(structure)
            expected_structure=structure_geometry(entry,structure_data)
            cells=set(structure_data["cellIds"])
            if cells & structure_cells: raise ValueError("Duplicate hull structure cell ID")
            structure_cells.update(cells)
            if n.get("data-component-geometry")!=component_geometry_module().metadata(expected_structure):
                raise ValueError("Hull structure geometry differs from its data")
        geom=n.get("data-component-geometry")
        generated_geometry=[c for c in n.iter() if c.get("data-generated-component-geometry")]
        if geom is not None or generated_geometry:
            if not entry or entry.get("kind")!="ship-component" or geom is None or len(generated_geometry)!=1:
                raise ValueError("Invalid component geometry metadata")
            spec=json.loads(geom)
            cg=component_geometry_module()
            expected=cg.render(spec)
            if ET.tostring(expected)!=ET.tostring(generated_geometry[0]):
                raise ValueError("Generated component geometry differs from its data")
            box=rect(list(map(float,n.get("data-catalogue-box","").split())))
            dims=cg.dimensions(spec)
            if not mount_groups and any(abs(a-b)>1e-6 for a,b in zip(box[2:],dims[2:])):
                raise ValueError("Generated component geometry bounds differ")
            transform=f"translate({box[0]:.15g} {box[1]:.15g})"
            if not mount_groups and n.get("transform")!=transform:
                raise ValueError("Generated component geometry position differs")
        box=rect(list(map(float,n.get("data-catalogue-box","").split())))
        if not tm.contains(viewport,box) or any(overlaps(box,r) for r in occupied):
            raise ValueError("Overlapping or out-of-page placement: "+n.get("data-catalogue-id"))
        if n.get("data-catalogue-kind")=="weapon-card":
            if not tm.contains(card_area_box,box): raise ValueError("Card outside card area")
            wid=n.get("data-weapon-id")
            if wid and wid in cards: raise ValueError("Duplicate weapon card: "+wid)
            if wid: cards[wid]=entry["id"]
        elif overlaps(box,card_area_box):
            raise ValueError("Component in weapon card area")
        occupied.append(box)
    for n in root.iter():
        wid=n.get("data-weapon-id")
        if n.get("data-catalogue-kind")=="ship-component" and wid and wid not in cards:
            raise ValueError("Missing weapon card: "+wid)
        if n.get("data-catalogue-kind")=="ship-component" and wid and cards[wid]!=n.get("data-weapon-card-id"):
            raise ValueError("Placed weapon card differs from attachment")
    sheet_groups=[n for n in root.iter() if n.get("data-generated-sensor-panel")]
    sheet_meta=[n for n in root.iter() if n.get("data-ship-sheet-data")]
    version=root.get("data-ship-sheet-version")
    if version not in (None,"1") or len(sheet_groups)!=(1 if version=="1" else 0) or len(sheet_meta)!=len(sheet_groups):
        raise ValueError("Invalid ship sheet data metadata")
    sheet_notes=[]
    if sheet_groups:
        if "sensorPanelLayout" not in m: raise ValueError("Template does not support ship data")
        data=json.loads(sheet_meta[0].text or "")
        ss=ship_sheet_module()
        rebuilt=ss.snapshot(data["record"],data["options"],data["panel"],m["slots"])
        if rebuilt!=data: raise ValueError("Ship sheet data differs from its source")
        for key,value in data["fields"].items():
            slot=m["slots"][key];node=slots[key]
            if "table" in slot:
                actual=[n.text or "" for n in node if n.get("data-column") is not None]
                if actual!=list(map(str,value)): raise ValueError("Generated ship table differs: "+key)
            elif "".join(node.itertext())!=slot.get("prefix","")+str(value):
                raise ValueError("Generated ship field differs: "+key)
        expected=ET.Element(S+"svg")
        group=ss.render(expected,rebuilt,m,tm.text_width)
        if ET.tostring(group)!=ET.tostring(sheet_groups[0]):
            raise ValueError("Generated sensor panel differs from ship data")
        shell=tm.shell(m)
        actual_ids={n.get("id"):n for n in root.iter() if n.get("id")}
        expected_ids={n.get("id"):n for n in shell.iter() if n.get("id")}
        for i in range(1407,1433):
            key="scscan"+str(i)
            if key not in actual_ids or actual_ids[key].attrib!=expected_ids[key].attrib:
                raise ValueError("Sensor panel grid differs from template")
        sheet_notes=data["notes"]
    armour=[n for n in root.iter() if n.get("data-generated-armour")]
    version=root.get("data-armour-version")
    if version not in (None,"1") or len(armour)!=(1 if version=="1" else 0):
        raise ValueError("Invalid generated armour metadata")
    if armour:
        metadata=[n for n in armour[0].iter() if n.get("data-armour-plan")]
        if len(metadata)!=1: raise ValueError("Missing armour plan")
        data=json.loads(metadata[0].text or "")
        targets=armour_targets(root)
        expected=ET.Element(S+"svg")
        blocked=occupied+[card_area_box]+[rect(r) for r in data["reserved"]]
        areas=[rect(m["regions"][k]["bounds"]) for k in ("shipDiagram","upperDiagram")]
        group=armour_module().render(expected,data["plan"],viewport,blocked,targets,tm.text_width,data["reserved"],areas)
        if ET.tostring(group)!=ET.tostring(armour[0]):
            raise ValueError("Generated armour differs from its plan")
    guides=[n for n in root.iter() if n.get("data-placement-guides")]
    auto_nodes=[n for n in root.iter() if n.get("data-auto-placement")]
    version=root.get("data-placement-layout-version")
    if version not in (None,"1") or len(guides)!=(1 if version=="1" else 0) or (auto_nodes and not guides):
        raise ValueError("Invalid placement guide metadata")
    if guides:
        pl=placement_layout_module()
        meta=[n for n in guides[0].iter() if n.get("data-placement-layout-data")]
        if len(meta)!=1: raise ValueError("Missing placement layout data")
        data=json.loads(meta[0].text or "")
        saved=data["config"]
        raw={k:saved[k] for k in ("enabled","showGuides","containFootprint","region","hullBounds",
                                  "origin","sections","gap","grid","assignments")}
        regions={k:rect(m["regions"][k]["bounds"]) for k in ("shipDiagram","upperDiagram")}
        cfg=pl.config(raw,regions)
        if cfg!=saved: raise ValueError("Placement guide configuration differs")
        nodes={}
        for n in root.iter():
            if not n.get("data-catalogue-id"): continue
            index=n.get("data-catalogue-index","")
            if not re.fullmatch(r"[0-9]+",index) or int(index) in nodes:
                raise ValueError("Invalid placement index")
            nodes[int(index)]=n
        auto_indices={int(n.get("data-catalogue-index")) for n in auto_nodes}
        records=data["placements"]
        if len(records)!=len(auto_indices) or {r["index"] for r in records}!=auto_indices:
            raise ValueError("Placement guide indices differ")
        static=[rect(r["bounds"]) for r in m["regions"].values() if r.get("protected")]
        static.extend(rect(r) for r in m.get("reserved",[]))
        static.extend(rect(r) for r in data["reserved"])
        boxes={i:rect(list(map(float,n.get("data-catalogue-box","").split()))) for i,n in nodes.items()}
        for r in records:
            i=r["index"];n=nodes[i];entry=catalogue().get(n.get("data-catalogue-id"),{})
            if entry.get("systemKind")!="weapon": raise ValueError("Invalid guided component")
            box=rect(r["box"])
            if any(abs(a-b)>1e-6 for a,b in zip(box,boxes[i])): raise ValueError("Placement guide box differs")
            anchor=pl.pair(r["anchor"],"anchor")
            if not 0<=anchor[0]<=box[2] or not 0<=anchor[1]<=box[3]: raise ValueError("Invalid placement anchor")
            arc=catalogue().get(r["arcId"],{})
            bearings=arc_metadata(arc)
            rotation=pl.num(r["rotation"],"rotation",-540,540)
            g=pl.guide(cfg,r["section"],bearings,rotation)
            if not pl.permitted(g,(box[0]+anchor[0],box[1]+anchor[1])):
                raise ValueError("Component outside section and arc guide")
            domain=cfg["hullBounds"] if cfg["containFootprint"] else cfg["regionBounds"]
            if not pl.contains(domain,box): raise ValueError("Component outside placement domain")
            space=pl.expand(box,cfg["gap"])
            if any(pl.overlaps(space,b) for b in static+ [v for j,v in boxes.items() if j!=i]):
                raise ValueError("Placement clearance differs")
            if n.get("data-mount-assembly"):
                spec=json.loads(n.get("data-mount-assembly"))
                if spec["arcId"]!=r["arcId"]: raise ValueError("Placement arc differs from mount")
                _,info=mount_entry(entry,json.loads(n.get("data-component-geometry")) if n.get("data-component-geometry") else None,spec)
                if abs(info["arcRotation"]-rotation)>1e-6: raise ValueError("Placement rotation differs from mount")
        expected=ET.Element(S+"svg")
        group=pl.draw(expected,cfg,records,catalogue(),arc_metadata,data["reserved"])
        if ET.tostring(group)!=ET.tostring(guides[0]): raise ValueError("Placement guide artwork differs")
    result={"template":name,"valid":True,"placements":sum(1 for n in root.iter() if n.get("data-catalogue-id"))}
    if sheet_notes: result["shipDataWarnings"]=sheet_notes
    if inventory_data and inventory_data["warnings"]: result["inventoryWarnings"]=inventory_data["warnings"]
    return result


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
    critical=sub.add_parser("critical",help="Inspect the critical profile linked to a catalogue item")
    critical.add_argument("id")
    arc=sub.add_parser("arc",help="Look up a source arc by clockwise bearings from bow")
    arc.add_argument("start",type=int);arc.add_argument("end",type=int)
    arc_info=sub.add_parser("arc-info",help="Read mechanical bearings by catalogue ID")
    arc_info.add_argument("id")
    sub.add_parser("audit")
    show=sub.add_parser("show"); show.add_argument("id")
    prev=sub.add_parser("preview"); prev.add_argument("output")
    build=sub.add_parser("compose"); build.add_argument("plan"); build.add_argument("output"); build.add_argument("--base"); build.add_argument("--template")
    hits=sub.add_parser("hit-charts",help="Generate d20 hit-chart ranges from a plan")
    hits.add_argument("plan")
    validate=sub.add_parser("validate-sheet"); validate.add_argument("svg")
    template_cmd=sub.add_parser("template",help="List, inspect or verify sheet templates")
    template_cmd.add_argument("action",choices=["list","show","check"])
    template_cmd.add_argument("id",nargs="?")
    args=p.parse_args()
    if args.command=="hit-charts":
        data=json.loads(pathlib.Path(args.plan).read_text())
        print(json.dumps(hit_charts_module().generate(data.get("hitChartPlan",data)),indent=2))
    elif args.command=="validate-sheet":
        print(json.dumps(validate_template_sheet(parse_svg(args.svg)),indent=2))
    elif args.command=="template":
        tm=templates_module()
        if args.action=="list":
            print(json.dumps(tm.names(),indent=2))
        else:
            if not args.id: raise ValueError("Specify a template ID")
            m=tm.manifest(args.id)
            tm.shell(m)
            print(json.dumps(m if args.action=="show" else {"id":m["id"],"valid":True},indent=2))
    elif args.command in ("list","search"):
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
    elif args.command=="critical":
        print(json.dumps(critical_details(catalogue()[args.id]),indent=2))
    elif args.command=="weapon":
        records=json.loads((CAT/"weapon-records.json").read_text())
        if args.id not in records:raise ValueError("Unknown weapon record")
        matches=[{"id":e["id"],"status":e.get("status"),"source":e.get("source",e.get("file")),
                  "kind":e["kind"]} for e in catalogue().values() if e.get("weaponId")==args.id]
        print(json.dumps({"record":records[args.id],"artworkCandidates":matches},indent=2))
    elif args.command=="audit":
        print((CAT/"index-summary.json").read_text())
    elif args.command=="show":
        entry=catalogue()[args.id]
        result=dict(entry)
        if critical_link(entry): result["criticalLink"]=critical_details(entry)
        if entry.get("kind")=="ship-component" and entry.get("systemKind")=="weapon":
            if "shared-card-"+entry["weaponId"] in catalogue():
                result.update(weapon_attachment(entry,catalogue()))
            else:
                result["weaponCardStatus"]="original-with-icon-required"
        print(json.dumps(result,indent=2))
    elif args.command=="preview":
        write_new(args.output,preview())
    else:
        plan=json.loads(pathlib.Path(args.plan).read_text())
        write_new(args.output,compose(plan,args.base,args.template))

if __name__=="__main__":
    main()
