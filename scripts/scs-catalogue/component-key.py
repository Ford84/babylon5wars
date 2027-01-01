"""Generate the source-backed icon recognition key on a standard SCS."""
import copy
import hashlib
import json
import pathlib
import re
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"
WEAPON_ICONS={"standard-particle-beam":"standard-particle-beam",
              "twin-array":"twin-array","medium-pulse-cannon":"pulse-cannon",
              "medium-laser-cannon":"medium-laser-cannon"}

def registry():
    data=json.loads((CAT/"legend-icons.json").read_text())
    if data["version"]!=1: raise ValueError("Unsupported component key icons")
    return data

def custom_artwork():
    data=json.loads((CAT/"custom-artwork.json").read_text())
    if data["version"]!=1: raise ValueError("Unsupported custom artwork catalogue")
    return data

def custom_icon(record):
    path=(CAT/record["file"]).resolve()
    if not path.is_relative_to(CAT.resolve()) or hashlib.sha256(path.read_bytes()).hexdigest()!=record["sha256"]:
        raise ValueError("Custom icon digest mismatch")
    return ET.parse(path).getroot()

def resolve(plan, entries, critical_link, weapons):
    """Use one row per mechanical system or weapon, in first-placement order."""
    spec=plan.get("componentKey",{})
    if spec is False: return None
    if spec is True: spec={}
    if not isinstance(spec,dict) or set(spec)-{"items","extra","labels","icons","exclude"}:
        raise ValueError("Invalid component key options")
    icons=registry()["icons"]
    labels=spec.get("labels",{}); overrides=spec.get("icons",{})
    exclude=spec.get("exclude",[])
    if not isinstance(labels,dict) or not isinstance(overrides,dict) or not isinstance(exclude,list):
        raise ValueError("Invalid component key overrides")
    placements=[p["id"] for p in plan.get("placements",[]) if p.get("id") in entries
                and entries[p["id"]].get("kind")=="ship-component"]
    approved_ids={p["id"] for p in plan.get("placements",[]) if p.get("approvedArtwork") is True}
    ids=spec.get("items",placements)
    extra=spec.get("extra",[])
    if not isinstance(ids,list) or not isinstance(extra,list):
        raise ValueError("Component key items and extra must be lists of catalogue IDs")
    result=[]; seen=set()
    for cid in ids+extra:
        if not isinstance(cid,str) or cid not in entries or entries[cid].get("kind")!="ship-component":
            raise ValueError("Invalid component key catalogue ID: "+str(cid))
        e=entries[cid]; link=critical_link(e) or {}
        kind=link.get("systemKind",e.get("systemKind"))
        wid=link.get("weaponId",e.get("weaponId"))
        shared=e.get("sharedComponentId")
        if kind=="structure" and cid not in approved_ids and not e.get("sharedPart"): continue
        identity=("weapon:"+wid if kind=="weapon" and wid else
                  "system:"+kind if kind and kind not in ("weapon","unresolved") else "catalogue:"+cid)
        if shared and shared.startswith("kind:"):
            identity="system:"+shared[5:]
        if cid in exclude or identity in exclude or identity in seen: continue
        seen.add(identity)
        default=WEAPON_ICONS.get(wid) if kind=="weapon" else kind
        icon=overrides.get(cid,overrides.get(identity,default if default in icons else cid))
        if shared and cid not in approved_ids:
            icon=overrides.get(cid,overrides.get(identity,shared))
            if icon!=shared:
                raise ValueError("Unknown component key icon or mismatched shared source: "+str(icon))
        if e.get("customIconId"):
            icon=cid
        if cid in approved_ids:
            if (cid in overrides and overrides[cid]!=cid) or (identity in overrides and overrides[identity]!=cid):
                raise ValueError("Approved artwork requires its reviewed source icon: "+cid)
            icon=cid
        if not isinstance(icon,str) or (icon not in icons and
                (icon not in entries or entries[icon].get("kind")!="ship-component")):
            raise ValueError("Unknown component key icon: "+str(icon))
        label=labels.get(cid,labels.get(identity))
        if label is None and shared and cid not in approved_ids:
            label=entries[shared]["label"]
        if label is None:
            label=(icons[icon]["label"] if icon in icons else
                   weapons[wid]["name"] if wid in weapons else
                   e.get("label",cid).split(" · ")[-1].replace("-"," ").title())
        if not isinstance(label,str) or not label.strip() or any(ord(c)<32 for c in label):
            raise ValueError("Invalid component key label: "+cid)
        row={"identity":identity,"catalogueId":cid,"icon":icon,"label":label}
        if cid in approved_ids: row["approvedArtwork"]=True
        result.append(row)
    return result

def prefix_ids(root,prefix):
    mapping={n.get("id"):prefix+n.get("id") for n in root.iter() if n.get("id")}
    for n in root.iter():
        for k,v in list(n.attrib.items()):
            if k=="id": n.set(k,mapping[v])
            else:
                v=re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+mapping.get(m[1],m[1])+")",v)
                if k.split("}")[-1]=="href" and v.startswith("#"): v="#"+mapping.get(v[1:],v[1:])
                n.set(k,v)

def render(root,items,layout,entries,artwork,fragment,text_width,component_library=None,fit_text=False):
    config=layout["componentKeyLayout"]; icons=registry()
    x,y,w,_=layout["regions"]["legend"]["bounds"]
    # Coordinates describe the inside of the original fixed-width frame.
    first=config["firstRow"]; pitch=config["rowPitch"]
    bottom=first+len(items)*pitch+config["bottomPadding"]
    if bottom>config["maxBottom"] and fit_text:
        first=config["maxBottom"]-len(items)*pitch-config["bottomPadding"]
        chart=layout["regions"]["hitCharts"]["bounds"]
        if first-13 < chart[1]+chart[3]+8:
            raise ValueError("Component key exceeds available page height")
        bottom=first+len(items)*pitch+config["bottomPadding"]
    if bottom>config["maxBottom"]: raise ValueError("Component key exceeds available page height")
    for item in items:
        width=text_width(item["label"],"City",config["fontSize"])
        if width>config["labelWidth"] and (not fit_text or config["fontSize"]*config["labelWidth"]/width < config["fontSize"]*.65):
            raise ValueError("Component key label too wide; supply a shorter label: "+item["label"])
    frames={n.get("id"):n for n in root.iter() if n.get("id")}
    for fid in config["frameElements"]:
        frame=frames[fid]
        original=frame.get("d")
        if original!="M101.25 15.75V205.873H15.75V15.75H101.25Z":
            raise ValueError("Unexpected component key frame")
        edge=format(config["sourceY"]-bottom,".6f").rstrip("0").rstrip(".")
        top=format(205.873+config["firstRow"]-first,".6f").rstrip("0").rstrip(".")
        frame.set("d",f"M101.25 {edge}V{top}H15.75V{edge}H101.25Z")
    group=ET.SubElement(root,S+"g",{"data-generated-component-key":"1"})
    meta=ET.SubElement(group,S+"metadata",{"data-component-key-data":"1"})
    meta.text=json.dumps(items,ensure_ascii=False,separators=(",",":"))
    for i,item in enumerate(items):
        icon=item["icon"]
        custom=custom_artwork()
        custom_id=entries.get(item["catalogueId"],{}).get("customIconId") or custom["componentIcons"].get(icon)
        if custom_id:
            record=custom["icons"][custom_id]; box=record["viewBox"]
            image=custom_icon(record)
        elif custom.get("sourceComponentIcons",{}).get(icon):
            shared=component_library.shared
            source_id=custom["sourceComponentIcons"][icon]
            image=shared.export(source_id,"icon")
            box=shared.systems[source_id]["icon"]["viewBox"]
        elif item.get("approvedArtwork"):
            if component_library is None or icon!=item["catalogueId"]:
                raise ValueError("Missing approved source icon")
            record=component_library.selection(icon)["icon"]
            image=component_library.export(icon,part="icon"); box=record["viewBox"]
        elif entries.get(icon,{}).get("sharedPart")=="component":
            shared=component_library.shared
            image=shared.export(icon,"icon")
            box=shared.systems[icon]["icon"]["viewBox"]
        elif icon in icons["icons"]:
            record=icons["icons"][icon]; box=record["viewBox"]
            image=artwork.extract(icons["source"],icons["sha256"],record["elements"],box)
        else:
            if icon not in entries or entries[icon].get("kind")!="ship-component":
                raise ValueError("Invalid component key icon: "+icon)
            box=entries[icon]["viewBox"]; image=fragment(entries[icon])
        # Strip text from fallback component drawings so mount numbers are not duplicated.
        if not custom_id and not item.get("approvedArtwork") and not entries.get(icon,{}).get("sharedPart"):
            for parent in image.iter():
                for child in list(parent):
                    if child.tag==S+"text": parent.remove(child)
        prefix_ids(image,"key-"+str(i)+"-")
        bx,by,bw,bh=box
        ix,iy,iw,ih=config["iconBox"]
        scale=min(iw/bw,ih/bh)
        dx=ix+(iw-bw*scale)/2; dy=first+i*pitch+iy+(ih-bh*scale)/2
        row=ET.SubElement(group,S+"g",{"data-key-identity":item["identity"],"data-key-icon":icon})
        art=ET.SubElement(row,S+"g",{"transform":f"translate({dx:.6f} {dy:.6f}) scale({scale:.8f}) translate({-bx:.6f} {-by:.6f})"})
        art.extend(list(image))
        font=config["fontSize"]
        width=text_width(item["label"],"City",font)
        if fit_text and width>config["labelWidth"]: font=round(font*config["labelWidth"]/width,4)
        label=ET.SubElement(row,S+"text",{"x":str(config["labelX"]),"y":str(first+i*pitch+config["baseline"]),
             "font-family":"City","font-size":str(font),"fill":"#231f20"})
        label.text=item["label"]
    return bottom
