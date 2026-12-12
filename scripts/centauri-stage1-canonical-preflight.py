"""Build actual canonical import dry-run bundles for the three single-layout logistics ships.
Never create a source-review receipt, apply an import or copy original PDFs to Git.
"""
import collections, hashlib, importlib.util, json, math, pathlib, re, sys, zipfile
import fitz
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("scs",ROOT/"scripts/import-scs.py")
scs=importlib.util.module_from_spec(spec); spec.loader.exec_module(scs)
NS="{http://www.w3.org/2000/svg}"
OUT=pathlib.Path(sys.argv[3]); OUT.mkdir(exist_ok=False,parents=True)
SOURCES={
 "centauri-civilian-freighter-v1-2e-rp2":("Centauri civilian freighter","13336d5b35cd3c45a64d5a8ae86be8f1ed1c51e98f2ea970ec146d3bcd21aa33",249,40,0,0,2,"centauri-cargo-shuttle"),
 "centauri-virlisi-v3-2e-s8":("centauri virlisi logistics ship","e6624ed833315db1e65d15e81c8208942528808f1b835bf14b240b981647a18d",631,88,27,0,3,"centauri-cargo-shuttle-11-thrust3"),
 "centauri-orto-v3-2e-wcr":("centauri orto troop transport","aa187ca0131b53bf1d2f077d592eef61cc88b462f0856429d61714b6c032b62f",535,198,0,96,3,"centauri-cargo-shuttle-11-thrust4")
}
def need(ok,msg):
 if not ok: raise ValueError(msg)
def digest(b):return hashlib.sha256(b).hexdigest()
def rows(cells):
 groups=[]
 for r in sorted(cells,key=lambda r:(r[1],r[0])):
  if not groups or abs(r[1]-groups[-1][0][1])>.35:groups.append([])
  groups[-1].append(r)
 return [len(g) for g in groups]
def cells(id,rects):return [{"id":id+":"+str(i+1),"rect":r} for i,r in enumerate(rects)]
def key(n):return re.sub(r"[^a-z0-9]+","_",n.lower()).strip("_")
def ratio(s):
 m=re.fullmatch(r"(\d+)(?:/(\d+))?\s*(?:x\s*)?speed",s)
 need(m,"Unreviewed turn ratio "+s)
 return {"numerator":int(m[1]),"denominator":int(m[2] or 1)}
def turn(r):return [math.ceil(i*r["numerator"]/r["denominator"]) for i in range(1,13)]
def track(g,id,kind,section,**extra):
 return dict(id=id,kind=kind,section=section,armour=g["armour"],verified=True,boxes=g["count"],rows=rows(g["cells"]),damageBoxes=cells(id,g["cells"]),**extra)
def match_chart(systems,section,token):
 physical=[s for s in systems if s["section"]==section]
 if token=="primary_structure": return ["primary_structure"]
 if token.endswith("_structure") or token=="side_structure":return [s["id"] for s in physical if s["kind"]=="structure"]
 if token=="retro_thrust" or token=="main_thrust":return [s["id"] for s in physical if s["kind"]=="thruster"]
 if token=="side_thrust":return [s["id"] for s in physical if s.get("thrustSection") in ("port","starboard")]
 if token=="cargo":return [s["id"] for s in physical if s["kind"]=="cargo"]
 if token.startswith("cargo_"):return [s["id"] for s in physical if s["id"]==token]
 if token=="hangar":return [s["id"] for s in physical if s["kind"]=="hangar"]
 if token in ("sensors","engine","reactor","command"):return [s["id"] for s in physical if s["id"]==token]
 return [s["id"] for s in physical if s.get("weaponCardId","").replace("-","_")==token]
def charts(raw,systems):
 result={};override={}
 for sec,table in raw.items():
  for section in (["port","starboard"] if sec=="side" else [sec]):
   result[section]=[];override[section]={}
   for lo,hi,t in table:
    token={"PRIMARY Hit":"primary","Structure":"primary_structure","Port/Stb Thrust":"side_thrust","Port/Stb Structure":"side_structure","C & C":"command","Forward Hangar":"hangar","Primary Hangar":"hangar"}.get(t,key(t))
    result[section].append([lo,hi,token])
    if token!="primary":
     ids=match_chart(systems,section,token)
     need(ids,"No physical hit candidate "+section+"/"+token)
     override[section][token]=ids
   need([v for a,b,t in result[section] for v in range(a,b+1)]==list(range(1,21)),"Incomplete chart")
 return result,override
def make(id,src,art):
 stem,sha,hullcount,cargocount,ordinarycount,armedcount,sensorpower,cargoprofile=SOURCES[id]
 candidate=json.loads(art.read(id+"/configuration-candidate.json"))
 pdf=src.read(stem+"/source.pdf")
 need(digest(pdf)==sha==candidate["source"]["sha256"],"Source digest mismatch")
 cfg=candidate["configuration"];common=candidate["common"]
 need(cfg["candidateId"]==id,"Configuration identity mismatch")
 systems=[];mounts=[];cargo=[];ordinary=[];armed=[];bays=[]
 arcs={a["number"]:a["arc"] for a in candidate["weaponMounts"]}
 medium=common["shipClass"]=="Medium Ship"
 with fitz.open(stream=pdf,filetype="pdf") as doc:
  p=doc[0]
  need(tuple(p.rect)==(0,0,612,792),"Source dimensions")
  drawings=p.get_drawings()
  vectors=[tuple(it[1].rect if it[0]=="qu" else it[1]) for path in drawings for it in path["items"] if it[0] in ("re","qu")]
  sequences={path["seqno"] for path in drawings}
  allcells=[b for g in candidate["groups"] for b in g["cells"]]
  need(len(allcells)==hullcount+cargocount+ordinarycount+armedcount,"Incorrect source cell total")
  need(len({tuple(r) for r in allcells})==len(allcells),"Duplicate cells")
  for r in allcells:need(any(max(abs(a-b) for a,b in zip(r,v))<.15 for v in vectors),"Cell not present in exact original")
  need(all(a["sourcePath"] in sequences for a in arcs.values()),"Source arc path absent")
  source_render=p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).tobytes("png")
 for g in candidate["groups"]:
  n=g["name"]; sec=g["section"]; rate=g["printedRating"]
  if sec=="small-craft":
   if n.startswith("cargo shuttle"):
    i=key(n);cargo.append(dict(id=i,boxes=g["count"],rows=rows(g["cells"]),damageBoxes=cells(i,g["cells"])))
   elif n.startswith("ordinary shuttle"):ordinary.append(cells(key(n),g["cells"]))
   elif n.startswith("Lakrit assault shuttle"):armed.append(cells(key(n),g["cells"]))
   else:raise ValueError(n)
   continue
  if "#" in n:
   number=int(n.rsplit("#",1)[1]);wid={"Twin Array":"twin-array","Light Particle Beam":"light-particle-beam","Particle Projector":"particle-projector"}[n.rsplit(" #",1)[0]]
   mid="weapon_"+str(number);a=arcs[number]
   systems.append(track(g,mid,"weapon",sec,mountNumber=number,weaponCardId=wid))
   mounts.append(dict(id=mid,mountNumber=number,weaponId=wid,section=sec,armour=g["armour"],damageBoxes=g["count"],arc={k:a[k] for k in ["start","end","coverageDegrees"]}|{"verified":True,"orientation":"source-verified","source":"Original SCS p1 numbered sector, vector sequence "+str(a["sourcePath"])}))
  elif n=="shared structure":systems.append(track(g,"primary_structure","structure","primary"))
  elif n.endswith("Structure"):systems.append(track(g,key(n),"structure",sec))
  elif n.startswith("Cargo "):systems.append(track(g,key(n),"cargo",sec,transferRate=rate))
  elif g["ratingMeaning"]=="thrust":
   direction="port" if n=="port thrust" else "starboard" if n=="starboard thrust" else sec
   systems.append(track(g,key(n),"thruster",sec,iconValue=rate,thrustSection=direction))
  elif n=="Sensors":systems.append(track(g,"sensors","sensor",sec,iconValue=rate,powerRequired=sensorpower))
  elif n=="Engine":systems.append(track(g,"engine","engine",sec,iconValue=rate))
  elif n=="Reactor":systems.append(track(g,"reactor","reactor",sec))
  elif n=="C & C":systems.append(track(g,"command","command",sec))
  elif n.endswith("Hangar"):
   bid="hangar_forward" if sec=="forward" else "hangar"
   systems.append(track(g,bid,"hangar",sec,iconValue=rate))
   b=dict(systemId=bid,section=sec,capacity=g["count"],launchRate=rate,fighters=0,shuttles=0,cargoFlyers=0,assaultShuttles=0)
   if medium or sec=="forward":b["cargoFlyers"]=g["count"]
   elif id.startswith("centauri-orto"):b["assaultShuttles"]=g["count"]
   else:b["shuttles"]=g["count"]
   bays.append(b)
  else:raise ValueError("Unmapped group "+n)
 need(sum(s["boxes"] for s in systems)==hullcount,"Hull cell mismatch")
 need(sum(s["boxes"] for s in cargo)==cargocount and sum(map(len,ordinary))==ordinarycount and sum(map(len,armed))==armedcount,"Craft cell mismatch")
 need(len({s["id"] for s in systems})==len(systems),"Duplicate system IDs")
 charts_,overrides=charts(common["hitCharts"],systems)
 tc=ratio(common["turnCost"]); td=ratio(common["turnDelay"])
 f,side=common["defence"];power,thrust=map(int,common["engineEfficiency"].split("/"))
 hangar=dict(fighters=0,shuttles=len(ordinary),cargoFlyers=len(cargo),cargoFlyerProfile=cargoprofile,cargoFlyerDamageBoxes=cargo[0]["boxes"],bays=bays)
 if ordinary:hangar.update(shuttleThrust=3,shuttleArmour=0,shuttleDamageBoxes=9,shuttleDefence=[10,11])
 if armed:hangar["assaultShuttles"]=len(armed)
 count=collections.Counter(m["weaponId"] for m in mounts)
 record=dict(schemaVersion=2,id=id,name=cfg["name"],faction="Centauri Republic",dataRevision=1,selectable=False,automaticCombatReady=False,modelDeferred=True,
 source=candidate["source"]|{"publication":candidate["source"]["archiveMember"].split("/")[0],"classification":"official-aog"},serviceYear=cfg["serviceYear"],combatPoints=cfg["combatPoints"],**{"class":"medium" if medium else "capital"},rammingFactor=common["rammingFactor"],jumpDelay=None,initiativeBonus=common["initiative"],extraPower=common["extraPower"],sensorStrength=next(s["iconValue"] for s in systems if s["kind"]=="sensor"),engineEfficiency={"power":power,"thrust":thrust},accelerationCost=common["accelDecelThrust"],pivotCost=common["pivot"],rollCost=common["roll"],turnCostRatio=tc,turnDelayRatio=td,turnCost=turn(tc),turnDelay=turn(td),defence=dict(forward=f,aft=f,port=side,starboard=side),shuttles=len(ordinary),hangarRate=sum(b["launchRate"] for b in bays),hangar=hangar,fighterComplement=[],weapons=[{"id":w,"mounts":n} for w,n in count.items()],weaponMounts=sorted(mounts,key=lambda m:m["mountNumber"]),scs={"sections":["forward","aft","primary"] if medium else ["forward","port","starboard","aft","primary"],"systems":systems,"cargoFlyerTracks":cargo},hitCharts=charts_,hitLocationOverrides=overrides,smallCraftDamageTracks={"ordinaryShuttles":ordinary,**({"assaultShuttles":armed} if armed else {})},damageDiagram={"totalBoxes":hullcount,"cargoFlyerBoxes":cargocount,"smallCraftBoxes":ordinarycount+armedcount,"sourceSha256":sha,"status":"source-vector-partition-rechecked","verifiedIndividualBoxes":True,"verifiedArmour":True},scsImage="/images/"+id+"-v1-schematic.svg")
 if armed:
  record["assaultShuttleComplement"]={"id":"centauri-lakrit-assault-shuttle","capacity":12,"combatPointsEach":20,"damageBoxesEach":8}
  record["sourceMechanics"]=[{"id":"lakrit-assault-shuttle","kind":"mechanic","description":"Twelve printed Lakrit assault shuttles in separate primary bay; source-bound shared runtime profile.","sourceReference":"WCR Orto v3 p1; Compendium PDF p135","printedData":{"capacity":12,"combatPointsEach":20,"damageBoxesEach":8,"thrust":6,"armour":1,"defence":[9,9],"offenceBonus":1,"initiativeBonus":9}}]
 dest=OUT/id;dest.mkdir()
 (dest/"ship.json").write_text(json.dumps(record,indent=2)+"\n")
 # Source remains in runner temp; no receipt created, no apply.
 (dest/"source.pdf").write_bytes(pdf)
 live,report=scs.convert_bytes(pdf)
 # Exact Raiders-2 PDF has a corrupt ToUnicode map in Engravers Gothic only:
 # raw 0x31..34 are extracted as Q..T and 0x41..46 as a..f.
 # The original rendered digits and cargo letters are independently reviewed.
 if sha=="13336d5b35cd3c45a64d5a8ae86be8f1ed1c51e98f2ea970ec146d3bcd21aa33":
  root=ET.fromstring(live)
  mapping=dict(zip("QRSTabcdef","1234ABCDEF"))
  corrected=collections.Counter()
  for text in root.iter(NS+"text"):
   if text.get("font-family")!="Engravers Gothic BT":continue
   for span in text.findall(NS+"tspan"):
    old=span.text or ""
    need(len(old)==1 and old in mapping,"Unexpected Freighter source encoding")
    corrected[old]+=1;span.text=mapping[old]
  need(sum(corrected.values())==38,"Freighter source character count changed")
  live=ET.tostring(root,encoding="utf-8",xml_declaration=True)
  report["source_specific_encoding_correction"]=dict(corrected)
  report["svg_sha256"]=digest(live)
 static,outline=scs.outline_positioned_text(live,ROOT/"public/fonts")
 (dest/(id+"-live.svg")).write_bytes(live)
 (dest/(id+"-v1-schematic.svg")).write_bytes(static)
 (dest/"source-render.png").write_bytes(source_render)
 samples=collections.defaultdict(list)
 for t in ET.fromstring(live).iter(NS+"text"):
  for span in t.findall(NS+"tspan"):
   value="".join(span.itertext()).strip()
   if value and value not in samples[t.get("font-family")]:samples[t.get("font-family")].append(value)
 (dest/"typography-candidate.json").write_text(json.dumps({"sourceSha256":sha,"fontIdentity":outline,"samples":{k:v[:15] for k,v in samples.items()},"visualAcceptance":"pending"},indent=2))
 (dest/"geometry-review.json").write_text(json.dumps({"originalSha256":sha,"matchedVectorCells":len(allcells),"hull":hullcount,"cargo":cargocount,"ordinary":ordinarycount,"assault":armedcount,"mounts":len(mounts),"sourceArcs":arcs,"fontReport":report,"staticSha256":digest(static),"liveSha256":digest(live),"registration":"not applied"},indent=2))
 print(id,len(allcells),"cells",len(mounts),"mounts",outline["outlinedGlyphs"],"actual-font glyphs",flush=True)
with zipfile.ZipFile(sys.argv[1]) as src,zipfile.ZipFile(sys.argv[2]) as art:
 for id in SOURCES:make(id,src,art)
