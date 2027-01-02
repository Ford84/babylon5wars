"""Connect reviewed hull inventory to SCS charts and recognition-key rows."""
import re

SECTIONS=("forward","port","starboard","aft","primary")

def inventory(record):
    if not isinstance(record,dict): return None
    if "inventory" in record: return record["inventory"]
    scs=record.get("scs")
    systems=scs.get("systems") if isinstance(scs,dict) else record.get("systems")
    if not isinstance(systems,list) or not ("hitCharts" in record or "weaponMounts" in record):
        return None
    return {"id":record.get("id"),"systems":systems,
            "weaponMounts":record.get("weaponMounts",[]),
            "hitCharts":record.get("hitCharts"),
            "hitLocationOverrides":record.get("hitLocationOverrides",{})}

def clean_inventory(raw):
    if not isinstance(raw,dict) or not isinstance(raw.get("id"),str) or not raw["id"]:
        raise ValueError("Ship inventory requires a hull ID")
    systems=raw.get("systems")
    if not isinstance(systems,list) or not systems: raise ValueError("Ship inventory requires systems")
    mounts=raw.get("weaponMounts",[])
    if not isinstance(mounts,list) or any(not isinstance(m,dict) for m in mounts):
        raise ValueError("Invalid inventory weapon mounts")
    by_mount={}
    for m in mounts:
        if not isinstance(m.get("id"),str) or m["id"] in by_mount: raise ValueError("Duplicate or invalid inventory mount")
        by_mount[m["id"]]=m
    out=[];seen=set()
    for s in systems:
        if not isinstance(s,dict) or not isinstance(s.get("id"),str) or not s["id"] or s["id"] in seen:
            raise ValueError("Duplicate or invalid inventory system")
        seen.add(s["id"])
        kind=s.get("kind")
        if not isinstance(kind,str) or not kind: raise ValueError("Missing inventory system kind: "+s["id"])
        m=by_mount.get(s["id"],{})
        wid=m.get("weaponId") or s.get("weaponId") or s.get("weaponCardId")
        if kind=="weapon" and not isinstance(wid,str): raise ValueError("Missing inventory weapon ID: "+s["id"])
        item={k:s[k] for k in ("id","kind","section","label","hitSections","hitWeight") if k in s}
        if wid: item["weaponId"]=wid
        out.append(item)
    if set(by_mount)-seen: raise ValueError("Inventory mount has no system: "+sorted(set(by_mount)-seen)[0])
    return {"id":raw["id"],"systems":out,"hitCharts":raw.get("hitCharts"),
            "hitLocationOverrides":raw.get("hitLocationOverrides",{})}

def title(token):
    return "PRIMARY Hit" if token=="primary" else re.sub(r"[_-]+"," ",token).title()

def prepare(raw,options,entries,weapons,key_module,critical_link,hit_module,key_spec=None,manual_plan=None):
    if not isinstance(options,dict) or set(options)-{"enabled","componentMap","hitLabels","targetMap","proposeCharts","requireRouting"}:
        raise ValueError("Invalid inventoryLayout options")
    for flag in ("enabled","requireRouting"):
        if flag in options and type(options[flag]) is not bool: raise ValueError("Invalid inventoryLayout "+flag)
    inv=clean_inventory(raw)
    systems={s["id"]:s for s in inv["systems"]}
    mapping=options.get("componentMap",{}); labels=options.get("hitLabels",{}); targets=options.get("targetMap",{})
    if not all(isinstance(x,dict) for x in (mapping,labels,targets)): raise ValueError("Invalid inventory mappings")
    if set(mapping)-systems.keys(): raise ValueError("Unknown inventory component mapping: "+sorted(set(mapping)-systems.keys())[0])
    if any(not isinstance(k,str) or not isinstance(v,str) or not v for k,v in labels.items()):
        raise ValueError("Invalid inventory hit labels")
    for token,ids in targets.items():
        if not isinstance(token,str) or not isinstance(ids,list) or not ids or any(i not in systems for i in ids):
            raise ValueError("Invalid inventory target map: "+str(token))
    icons=key_module.registry()["icons"]
    spec={} if key_spec is None or key_spec is True else key_spec
    if not isinstance(spec,dict) or set(spec)-{"items","extra","labels","icons","exclude"}:
        raise ValueError("Inventory mode requires an enabled component key")
    key_labels=spec.get("labels",{}); key_icons=spec.get("icons",{}); excludes=spec.get("exclude",[])
    if not isinstance(key_labels,dict) or not isinstance(key_icons,dict) or not isinstance(excludes,list):
        raise ValueError("Invalid component key overrides")
    candidates=[e for e in entries.values() if e.get("kind")=="ship-component"]
    by_identity={}
    for e in candidates:
        link=critical_link(e) or {}
        kind=link.get("systemKind",e.get("systemKind")); wid=link.get("weaponId",e.get("weaponId"))
        ident=("weapon:"+wid if kind=="weapon" and wid else "system:"+kind if kind else None)
        if ident: by_identity.setdefault(ident,[]).append(e)
    result=[];seen=set();warnings=[];chosen={}
    for sys in inv["systems"]:
        kind=sys["kind"]; wid=sys.get("weaponId"); sid=sys["id"]
        if kind=="structure": continue
        ident="weapon:"+wid if kind=="weapon" and wid else "system:"+kind
        if ident in excludes or sid in excludes: continue
        if ident in seen: continue
        if kind=="weapon" and wid not in weapons: raise ValueError("Unknown inventory weapon: "+str(wid))
        if sid in mapping:
            entry=entries.get(mapping[sid],{})
            if entry.get("kind")!="ship-component": raise ValueError("Invalid inventory component ID: "+sid)
        else:
            pool=by_identity.get(ident,[])
            if not pool: raise ValueError("No catalogue component for "+sid+"; supply inventoryLayout.componentMap")
            entry=min(pool,key=lambda e:(not(e.get("hull")==inv["id"] and e.get("system")==sid),e["id"]))
        cid=entry["id"]
        if cid in excludes: continue
        icon=key_icons.get(sid,key_icons.get(ident,key_icons.get(cid)))
        if icon is None:
            default=key_module.WEAPON_ICONS.get(wid) if kind=="weapon" else kind
            icon=default if default in icons else cid
        if icon not in icons and (icon not in entries or entries[icon].get("kind")!="ship-component"):
            raise ValueError("Invalid key icon: "+str(icon))
        label=key_labels.get(sid,key_labels.get(ident,key_labels.get(cid)))
        if label is None:
            label=(icons[icon]["label"] if icon in icons else weapons[wid]["name"] if kind=="weapon" else sys.get("label") or
                   (icons[icon]["label"] if icon in icons else title(kind)))
        if not isinstance(label,str) or not label.strip() or any(ord(c)<32 for c in label):
            raise ValueError("Invalid inventory key label: "+sid)
        result.append({"identity":ident,"catalogueId":cid,"icon":icon,"label":label})
        seen.add(ident);chosen[sid]=cid
        if entry.get("hull")!=inv["id"] or entry.get("system")!=sid:
            warnings.append("Reference artwork used for "+sid+": "+cid)
    # Explicit key lists can restrict artwork choices, but must still cover inventory identities.
    if "items" in spec or "extra" in spec:
        explicit=key_module.resolve({"componentKey":spec},entries,critical_link,weapons)
        if not seen.issubset({i["identity"] for i in explicit}):
            raise ValueError("Component key omits inventory identities: "+", ".join(sorted(seen-{i["identity"] for i in explicit})))
        result=explicit
    overrides=inv["hitLocationOverrides"]
    if not isinstance(overrides,dict): raise ValueError("Invalid inventory hit-location overrides")
    routes={k:[k] for k in systems};routes.update(targets)
    section_routes={section:dict(routes) for section in SECTIONS}
    for section,table in overrides.items():
        if section not in SECTIONS or not isinstance(table,dict): raise ValueError("Invalid inventory hit-location section")
        for token,ids in table.items():
            if not isinstance(ids,list) or not ids or any(not isinstance(i,str) for i in ids):
                raise ValueError("Invalid inventory hit-location target: "+str(token))
            section_routes[section][token]=ids
            unknown=set(ids)-systems.keys()
            if unknown: warnings.append("Unresolved route "+section+"/"+token+": "+", ".join(sorted(unknown)))
    charts=inv["hitCharts"]
    auto=None
    if manual_plan is not None:
        if options.get("proposeCharts") is not None: raise ValueError("Choose hitChartPlan or inventoryLayout.proposeCharts")
        auto=manual_plan
    elif options.get("proposeCharts") is not None:
        specs=options["proposeCharts"]
        if not isinstance(specs,dict): raise ValueError("proposeCharts must contain chart specifications")
        definitions=[]
        for s in inv["systems"]:
            if s.get("hitSections"):
                definitions.append({"id":s["id"],"label":s.get("label") or title(s["id"]),
                                    "sections":s["hitSections"],"weight":s.get("hitWeight",1)})
        auto={"systems":definitions,"charts":specs,"labels":labels}
    elif charts is not None:
        if not isinstance(charts,dict) or set(charts)!=set(SECTIONS): raise ValueError("Inventory needs five hit charts")
        tokens=sorted({row[2] for rows in charts.values() for row in rows if isinstance(row,list) and len(row)==3})
        display={t:labels.get(t,title(t)) for t in tokens}
        auto={"labels":display,"charts":{k:{"rows":v} for k,v in charts.items()},
              "source":"Registered inventory "+inv["id"]+" hitCharts"}
    if auto is None:
        warnings.append("No hit charts supplied for ship inventory")
        if options.get("requireRouting"): raise ValueError("Inventory hit routing requires charts")
    if auto is not None:
        generated=hit_module.generate(auto)
        routed=set()
        for section,rows in generated["hitCharts"].items():
            for _,_,token in rows:
                if token=="primary" and section!="primary": continue
                ids=section_routes[section].get(token)
                if ids is None:
                    warnings.append("Unmapped hit target: "+section+"/"+token)
                else:
                    routed.update(i for i in ids if i in systems)
        for sid,s in systems.items():
            if s["kind"]!="structure" and sid not in routed:
                warnings.append("No hit route for inventory system: "+sid)
        if options.get("requireRouting") and any(w.startswith(("Unresolved route","Unmapped hit target","No hit route")) for w in warnings):
            raise ValueError("Incomplete inventory hit routing: "+"; ".join(warnings))
    return {"inventory":inv,"options":options,"keySpec":spec,"key":result,
            "hitPlan":auto,"warnings":warnings}
