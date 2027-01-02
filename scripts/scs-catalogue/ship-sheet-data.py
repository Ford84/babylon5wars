"""Format reviewed hull data for the standard SCS header and sensor panel."""
import json
import importlib.util
from functools import lru_cache
import pathlib
import subprocess
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
S="{http://www.w3.org/2000/svg}"

def integer(v,name,minimum=0):
    if type(v) is not int or v<minimum: raise ValueError("Invalid ship sheet "+name)
    return v

def ratio(v,name):
    if not isinstance(v,dict) or set(v)!={"numerator","denominator"}:
        raise ValueError("Invalid ship sheet "+name)
    return integer(v["numerator"],name),integer(v["denominator"],name,1)

@lru_cache(maxsize=1)
def compact_module():
    spec=importlib.util.spec_from_file_location("compact_scs",pathlib.Path(__file__).with_name("compact_scs.py"))
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def record_from_spec(spec):
    if not isinstance(spec,dict) or set(spec)-{"registryId","record","fieldOverrides","movementBasis"}:
        raise ValueError("Invalid shipData options")
    if ("registryId" in spec)==("record" in spec):
        raise ValueError("Choose shipData registryId or record")
    if "registryId" in spec:
        ident=spec["registryId"]
        if not isinstance(ident,str) or not ident or len(ident)>200 or ident.startswith("-"):
            raise ValueError("Invalid hull registry ID")
        script=pathlib.Path(__file__).with_name("export-ship-sheet-data.mjs")
        result=subprocess.run(["node",str(script),ident],cwd=ROOT,text=True,capture_output=True)
        if result.returncode: raise ValueError("Cannot export hull: "+result.stderr.strip())
        return json.loads(result.stdout)
    record=spec["record"]
    if not isinstance(record,dict) or not isinstance(record.get("id"),str) or not record["id"]:
        raise ValueError("Ship record requires an ID")
    return compact_module().expand_record(record)

def fields(record,options,slots):
    out={};notes=[]
    def put(k,v):
        if v is not None:
            if isinstance(v,bool) or not isinstance(v,(str,int)) or (isinstance(v,str) and any(ord(c)<32 for c in v)):
                raise ValueError("Invalid ship sheet "+k)
            out[k]=v
    for field,key in (("shipName","name"),("inService","serviceYear"),("pointValue","combatPoints"),
                      ("rammingFactor","rammingFactor"),("extraPower","extraPower"),
                      ("initiativeBonus","initiativeBonus")):
        if key in record:
            v=record[key]
            if v is None and key in ("serviceYear","combatPoints"):v="N/A"
            put(field,v)
    if "serviceYear" not in record and isinstance(record.get("servicePeriod"),dict) and "start" in record["servicePeriod"]:
        put("inService",record["servicePeriod"]["start"])
    classes={"capital":"Capital Ship","heavy_combat":"Heavy Combat Ship","medium":"Medium Ship",
             "light_combat":"Light Combat Ship","base":"Base","fighter":"Fighter","other":"Other"}
    if "class" in record:
        if not isinstance(record["class"],str):raise ValueError("Invalid ship sheet class")
        put("shipClass",classes.get(record["class"],record["class"]))
    for field,key,suffix in (("jumpDelay","jumpDelay"," Turns"),("accelDecel","accelerationCost"," Thrust")):
        if key in record:put(field,"N/A" if record[key] is None else str(integer(record[key],key))+suffix)
    for field,key in (("pivotCost","pivotCost"),("rollCost","rollCost")):
        if key not in record:continue
        v=record[key]
        if v is None:put(field,"N/A")
        elif isinstance(v,list) and len(v)==2:
            put(field,"+".join(str(integer(n,key)) for n in v)+" Thrust")
        else:raise ValueError("Invalid ship sheet "+key)
    if "engineEfficiency" in record:
        e=record["engineEfficiency"]
        if isinstance(e,dict):
            put("engineEfficiency",str(integer(e.get("power"),"engine power"))+"/"+
                str(integer(e.get("thrust"),"engine thrust",1)))
        elif type(e) is int:put("engineEfficiency",str(integer(e,"engine efficiency"))+"/1")
        elif e is None:put("engineEfficiency","N/A")
        else:raise ValueError("Invalid ship sheet engineEfficiency")
    d=record.get("defence")
    if d is not None:
        if not isinstance(d,dict):raise ValueError("Invalid ship sheet defence")
        for field,a,b in (("forwardAftDefense","forward","aft"),("starboardPortDefense","starboard","port")):
            if a in d and b in d:
                x=integer(d[a],a);y=integer(d[b],b)
                put(field,str(x) if x==y else str(x)+"/"+str(y))
    src=record.get("source",{})
    if isinstance(src,dict):put("versionLabel",src.get("revision") or src.get("sheetRevision"))
    basis=options.get("movementBasis","printed")
    if basis not in ("printed","ratios"):raise ValueError("Invalid movementBasis")
    out["speedTable"]=list(range(1,13))
    for field,key,rkey in (("turnCostTable","turnCost","turnCostRatio"),
                           ("turnDelayTable","turnDelay","turnDelayRatio")):
        printed=record.get(key)
        if printed is not None:
            if not isinstance(printed,list) or len(printed)!=12:
                raise ValueError("Expected twelve printed "+key+" entries")
            printed=[None if n is None else integer(n,key) for n in printed]
        computed=None
        resolved=record.get(rkey)
        divisor_key=key+"Divisor"
        if resolved is None and divisor_key in record and printed is not None and all(n is not None for n in printed):
            divisor=integer(record[divisor_key],divisor_key,1)
            # A printed divisor and all twelve cells can sometimes determine
            # exactly one numerator. Ambiguous values remain unresolved.
            lo=max(0,max(((n-1)*divisor)//speed+1 for speed,n in enumerate(printed,1)))
            hi=min((n*divisor)//speed for speed,n in enumerate(printed,1))
            if lo==hi:
                resolved={"numerator":lo,"denominator":divisor}
                notes.append(key+" ratio derived from printed cells and divisor")
        if resolved is not None:
            a,b=ratio(resolved,rkey)
            computed=[(speed*a+b-1)//b for speed in range(1,13)]
            put(key,(str(a) if b==1 else str(a)+"/"+str(b))+" Speed")
        if printed is not None and computed is not None and printed!=computed:
            notes.append(key+" printed table differs from ratio")
        chosen=computed if basis=="ratios" and computed is not None else printed if printed is not None else computed
        if chosen is not None:out[field]=["-" if n is None else n for n in chosen]
    overrides=options.get("fieldOverrides",{})
    if not isinstance(overrides,dict) or set(overrides)-(set(out) | {
            "shipName","shipClass","inService","pointValue","rammingFactor","jumpDelay","turnCost",
            "turnDelay","accelDecel","pivotCost","rollCost","forwardAftDefense","starboardPortDefense",
            "engineEfficiency","extraPower","initiativeBonus","speedTable","turnCostTable","turnDelayTable",
            "versionLabel"}):
        raise ValueError("Invalid shipData fieldOverrides")
    out.update(overrides)
    return out,notes

def sensors(record,panel):
    if panel is None:panel={}
    if not isinstance(panel,dict) or set(panel)-{"showStrength","defensiveEW","targets","extraEW"}:
        raise ValueError("Invalid sensorPanel")
    show=panel.get("showStrength",True)
    if type(show) is not bool:raise ValueError("Invalid sensorPanel showStrength")
    strength=record.get("sensorStrength")
    arrays=record.get("systems",[])
    if not isinstance(arrays,list):raise ValueError("Invalid ship sensor systems")
    sensors=[];seen=set()
    for sys in arrays:
        if not isinstance(sys,dict):raise ValueError("Invalid ship sensor system")
        if sys.get("kind")!="sensor":continue
        ident=sys.get("id")
        if not isinstance(ident,str) or not ident or ident in seen:raise ValueError("Invalid sensor ID")
        seen.add(ident)
        rating=sys.get("sensorStrength")
        if rating is None:rating=sys.get("iconValue")
        if rating is not None:integer(rating,"sensor array strength")
        sensors.append({"id":ident,"strength":rating})
    if strength is None and len(sensors)==1:strength=sensors[0]["strength"]
    if strength is not None:integer(strength,"sensor strength")
    extra=integer(panel.get("extraEW",0),"extra EW")
    defence=panel.get("defensiveEW")
    if defence is not None:integer(defence,"defensive EW")
    targets=panel.get("targets",[])
    if not isinstance(targets,list) or len(targets)>6:raise ValueError("At most six sensor targets")
    result=[];ids=set();spent=defence or 0
    for t in targets:
        if not isinstance(t,dict) or set(t)!={"target","offensiveEW"}:
            raise ValueError("Sensor target needs target and offensiveEW")
        ident=t["target"]
        if not isinstance(ident,str) or not ident.strip() or ident in ids or any(ord(c)<32 for c in ident):
            raise ValueError("Invalid or duplicate sensor target")
        ids.add(ident);ew=integer(t["offensiveEW"],"offensive EW");spent+=ew
        result.append({"target":ident,"offensiveEW":ew})
    if spent and strength is None:raise ValueError("EW allocation requires sensor strength")
    if strength is not None and spent>strength+extra:raise ValueError("EW allocation exceeds sensor strength")
    return {"strength":strength,"arrays":sensors,"showStrength":show,"defensiveEW":defence,
            "targets":result,"extraEW":extra}

def snapshot(record,options,panel,slots):
    if not isinstance(record,dict) or not isinstance(record.get("id"),str) or not record["id"]:
        raise ValueError("Ship record requires an ID")
    if not isinstance(options,dict) or set(options)-{"fieldOverrides","movementBasis"}:
        raise ValueError("Invalid ship sheet options")
    keys=("id","name","class","source","serviceYear","combatPoints","rammingFactor",
          "jumpDelay","initiativeBonus","extraPower","engineEfficiency","accelerationCost",
          "pivotCost","rollCost","turnCost","turnDelay","turnCostRatio","turnDelayRatio",
          "turnCostDivisor","turnDelayDivisor","servicePeriod","defence","sensorStrength")
    systems=record.get("systems",record.get("scs",{}).get("systems",[]) if isinstance(record.get("scs",{}),dict) else [])
    if not isinstance(systems,list) or any(not isinstance(x,dict) for x in systems):
        raise ValueError("Invalid ship sensor systems")
    clean={k:record[k] for k in keys if k in record}
    clean["systems"]=[{k:s[k] for k in ("id","kind","sensorStrength","iconValue") if k in s}
                       for s in systems if s.get("kind")=="sensor"]
    out,notes=fields(clean,options,slots)
    sensor=sensors(clean,panel)
    if sensor["strength"] is None:notes.append("No aggregate sensor strength supplied")
    return {"record":clean,"options":options,"panel":panel or {},"fields":out,
            "notes":notes,"sensors":sensor}

def prepare(spec,panel,slots):
    record=record_from_spec(spec)
    options={k:spec[k] for k in ("fieldOverrides","movementBasis") if k in spec}
    return snapshot(record,options,panel,slots)

def render(root,data,layout,text_width):
    cfg=layout["sensorPanelLayout"];sensor=data["sensors"]
    group=ET.SubElement(root,S+"g",{"data-generated-sensor-panel":"1"})
    def label(value,x,y,size,cell_width,kind,anchor="middle"):
        text=str(value)
        if text_width(text,"City",size)>cell_width:
            raise ValueError("Sensor panel value exceeds cell width: "+text)
        n=ET.SubElement(group,S+"text",{"x":str(x),"y":str(y),"font-family":"City",
            "font-size":str(size),"text-anchor":anchor,"fill":"#231f20","data-sensor-field":kind})
        n.text=text
    if sensor["showStrength"] and sensor["strength"] is not None:
        label("SR "+str(sensor["strength"]),cfg["strengthX"],cfg["strengthBaseline"],cfg["strengthFont"],
              cfg["strengthWidth"],"strength")
    if sensor["defensiveEW"] is not None:
        label(sensor["defensiveEW"],cfg["defensiveX"],cfg["defensiveBaseline"],cfg["fontSize"],
              cfg["cellWidth"],"defensiveEW")
    for i,t in enumerate(sensor["targets"]):
        y=cfg["firstBaseline"]+i*cfg["rowPitch"]
        label(t["target"],cfg["targetX"],y,cfg["fontSize"],cfg["cellWidth"],"target-"+str(i))
        label(t["offensiveEW"],cfg["offensiveX"],y,cfg["fontSize"],cfg["cellWidth"],"offensiveEW-"+str(i))
    meta=ET.SubElement(root,S+"metadata",{"data-ship-sheet-data":"1"})
    meta.text=json.dumps(data,sort_keys=True,separators=(",",":"),ensure_ascii=False)
    return group
