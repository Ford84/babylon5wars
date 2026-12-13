"""Phase 9B: reconstruct seven independent source-backed logistics draft sheets.
No registration, source-review receipt, or production changes are performed.
The exact earlier source and candidate archives are required.
"""
import collections,copy,hashlib,importlib.util,json,math,pathlib,re,sys,zipfile
import xml.etree.ElementTree as ET
import fitz
from fontTools.ttLib import TTFont
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("scs",ROOT/"scripts/import-scs.py")
scs=importlib.util.module_from_spec(spec);spec.loader.exec_module(scs)
N="{http://www.w3.org/2000/svg}";H="{http://www.w3.org/1999/xlink}href"
ET.register_namespace("",N[1:-1]);ET.register_namespace("xlink","http://www.w3.org/1999/xlink")
IDS={
"centauri-light-transport-v1-2e-rp2":"Centauri Light Transport",
"centauri-light-transport-armed-v1-2e-rp2":"Centauri Light Transport",
"centauri-armus-v2-2e-s8":"centauri armus - capit freighter",
"centauri-capit-v2-2e-s8":"centauri armus - capit freighter",
"centauri-asturias-v1-2e-v6":"centauri asturias carrier",
"centauri-asturias-v1-2e-v6-2005":"centauri asturias carrier",
"centauri-asturias-v1-2e-v6-2012":"centauri asturias carrier"}
HASHES={
"Centauri Light Transport":"37ac99d918dc57bb9e164da4401ef1d720265dccaa85cbd3c9abd985ddaed1f7",
"centauri armus - capit freighter":"dba34a6ec5bfc54edf2766f0469ea0bf6a2fa48039cd1af103e75203780677de",
"centauri asturias carrier":"d1528df4b4267ec833d191ef67be2c26e34ac064aabf44adf144d3d9c7853c39"}
def need(ok,msg):
 if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def key(s):return re.sub(r"[^a-z0-9]+","_",s.lower()).strip("_")
def box(c):return [min(r[0] for r in c),min(r[1] for r in c),max(r[2] for r in c),max(r[3] for r in c)]
def sub(p,t,**a):return ET.SubElement(p,N+t,{k.replace("_","-"):str(v) for k,v in a.items()})
def xy(p):return f"{p.x:.6f} {p.y:.6f}"
def pathdata(d):
 out=[];last=None
 for item in d["items"]:
  kind=item[0]
  if kind in ("l","c"):
   p=item[1]
   if last is None or abs(p-last)>0.001:
    if last is not None and d.get("closePath"):out.append("Z")
    out.append("M"+xy(p))
   if kind=="l":out.append("L"+xy(item[2]))
   else:out.append("C"+" ".join(xy(q) for q in item[2:]))
   last=item[-1]
  elif kind=="re":
   r=item[1];out.append(f"M{r.x0} {r.y0}H{r.x1}V{r.y1}H{r.x0}Z");last=None
  elif kind=="qu":
   q=item[1];out.append("M"+xy(q.ul)+" L"+xy(q.ur)+" L"+xy(q.lr)+" L"+xy(q.ll)+" Z");last=None
  else:raise ValueError("Unexpected hull drawing "+kind)
 if d.get("closePath"):out.append("Z")
 return " ".join(out)
def colour(c):return "#"+"".join(f"{round(255*v):02x}" for v in c) if c else "none"
FONT={}
def label(parent,text,x,y,size,family="City",fill="#231f20",width=None,centre=False):
 if family not in FONT:
  filename,ps=scs.OUTLINE_FONTS[family];font=TTFont(ROOT/"public/fonts"/filename)
  need(font["name"].getDebugName(6)==ps,"Unexpected font identity");FONT[family]=font
 f=FONT[family];cm=f.getBestCmap();metrics=f["hmtx"].metrics;units=f["head"].unitsPerEm
 advances=[metrics[cm[ord(ch)]][0]/units for ch in text]
 if width is not None:size=min(size,width/sum(advances))
 if centre:x-=sum(advances)*size/2
 pos=[]
 for a in advances:pos.append(x);x+=a*size
 t=sub(parent,"text",font_family=family,font_weight=500 if family=="City" else 400,font_size=f"{size:.6f}",fill=fill)
 t.set("{http://www.w3.org/XML/1998/namespace}space","preserve")
 sub(t,"tspan",x=" ".join(f"{n:.6f}" for n in pos),y=y).text=text
def rect(parent,r,fill="white"):
 return sub(parent,"rect",x=r[0],y=r[1],width=r[2]-r[0],height=r[3]-r[1],fill=fill)
def system(g,id,kind,section,**extra):
 cells=g["cells"];rs=[]
 for r in sorted(cells,key=lambda r:(r[1],r[0])):
  if not rs or abs(r[1]-rs[-1][0][1])>.35:rs.append([])
  rs[-1].append(r)
 return dict(id=id,kind=kind,section=section,armour=g["armour"],verified=True,boxes=len(cells),rows=[len(r) for r in rs],damageBoxes=[dict(id=id+":"+str(i+1),rect=r) for i,r in enumerate(cells)],**extra)
def turn(s):
 m=re.fullmatch(r"(\d+)(?:/(\d+))?\s*(?:x\s*)?speed",s);need(m,"Bad turn formula "+s)
 a,b=int(m[1]),int(m[2] or 1)
 return {"numerator":a,"denominator":b},[math.ceil(i*a/b) for i in range(1,13)]
def move(r,dx,dy):return [r[0]+dx,r[1]+dy,r[2]+dx,r[3]+dy]
def main(id,stem,src,art,out):
 pdf=src.read(stem+"/source.pdf");orig=json.loads(src.read(stem+"/source-candidate.json"))
 c=json.loads(art.read(id+"/configuration-candidate.json"));cfg=c["configuration"];common=c["common"];groups=copy.deepcopy(c["groups"])
 digest=sha(pdf);need(digest==HASHES[stem]==c["source"]["sha256"],"Original digest mismatch")
 need(cfg["candidateId"]==id,"Candidate mismatch")
 sourcegroups={g["group"]:g for g in orig["groups"]}
 doc=fitz.open(stream=pdf,filetype="pdf");p=doc[0];draw=p.get_drawings()
 v=[tuple(it[1].rect if it[0]=="qu" else it[1]) for d in draw for it in d["items"] if it[0] in ("re","qu")]
 for g in groups:
  original=sourcegroups[g["group"]]
  need(len(original["cells"])==len(g["cells"]),"Source group changed size")
  need(all(any(max(abs(a-b) for a,b in zip(r,s))<.15 for s in v) for r in original["cells"]),"Unmatched source rectangle")
  ob,nb=box(original["cells"]),box(g["cells"])
  dx,dy=nb[0]-ob[0],nb[1]-ob[1]
  need(all(any(max(abs(a-b) for a,b in zip(move(r,dx,dy),s))<.03 for s in g["cells"]) for r in original["cells"]),"Non-rigid draft source translation")
 # Base conversion uses the canonical converter and exact bundled font names.
 # Exact S8 source has one Times-Roman discretionary hyphen in its
 # combined Armus/Capit title; that title is replaced in each standalone.
 # Do not substitute the ancillary face or retain the inactive glyph.
 if stem=="centauri armus - capit freighter":
  spans=[s for b in p.get_text("dict")["blocks"] for l in b.get("lines",[]) for s in l["spans"] if "Times" in s["font"]]
  need(len(spans)==1 and spans[0]["text"]=="\u00ad","Unexpected Times source content")
  live,report=scs.convert_bytes(pdf,{"Times":"Times"})
 else:live,report=scs.convert_bytes(pdf)
 source=ET.fromstring(live)
 if stem=="centauri armus - capit freighter":
  removed=0
  for node in source.iter():
   for ch in list(node):
    if ch.tag==N+"text" and ch.get("font-family")=="Times":
     need("".join(ch.itertext()).strip() in ("","\u00ad","-"),"Unexpected inactive title glyph")
     node.remove(ch);removed+=1
  need(removed==1,"Expected exactly one removed title glyph")
 lcv=stem=="Centauri Light Transport";capit=id.startswith("centauri-capit");ast="asturias" in id;year=cfg["serviceYear"]
 if lcv:
  code=dict(zip("QRSTa","1234A"));changed=0
  for t in source.iter(N+"text"):
   if t.get("font-family")=="Engravers Gothic BT":
    for sp in t.findall(N+"tspan"):
     old=sp.text or "";need(all(ch in code for ch in old),"Unexpected Light Transport glyph")
     sp.text="".join(code[ch] for ch in old);changed+=len(old)
  need(changed==43,"Light Transport character count differs from original")
 root=ET.Element(N+"svg",{"width":"612","height":"792","viewBox":"0 0 612 792"})
 defs=sub(root,"defs")
 def clone_art(g,tag):
  prefix=id+"-"+tag+"-"
  ids={e.get("id"):prefix+e.get("id") for e in source.iter() if e.get("id")}
  for child in source:
   c=copy.deepcopy(child)
   for e in c.iter():
    for k,v in list(e.attrib.items()):
     if k=="id" and v in ids:e.set(k,ids[v])
     elif v.startswith("#") and v[1:] in ids:e.set(k,"#"+ids[v[1:]])
     elif "url(#" in v:e.set(k,re.sub(r"url\(#([^)]*)\)",lambda m:"url(#"+ids.get(m[1],m[1])+")",v))
   g.append(c)
 rect(root,[0,0,612,792]);layer=sub(root,"g",id=id+"-artwork")
 clone_art(layer,"base")
 notes=[];copies=[];serial=0
 def clip(r):
  nonlocal serial
  serial+=1;name=id+"-clip-"+str(serial);cp=sub(defs,"clipPath",id=name,clipPathUnits="userSpaceOnUse");rect(cp,r,"black");return "url(#"+name+")"
 def paste(r,dx,dy):
  dest=move(r,dx,dy);g=sub(layer,"g",clip_path=clip(dest));clone_art(sub(g,"g",transform=f"translate({dx:.6f} {dy:.6f})"),"paste-"+str(serial));copies.append({"source":r,"destination":dest})
 def restore(r):
  rect(layer,r)
  if lcv:return
  g=sub(layer,"g",clip_path=clip(r))
  seq=[2] if ast else [12,13]
  for n in seq:
   d=next(d for d in draw if d["seqno"]==n)
   sub(g,"path",d=pathdata(d),fill=colour(d.get("fill")),stroke=colour(d.get("color")),stroke_width=d.get("width") or 0,stroke_linejoin="round",fill_rule="evenodd")
 def vector_copy(seqs,transform):
  # Draw only the source symbol's actual paths, not the adjacent panel
  # backgrounds, armour text, arc edges or conversion instructions.
  g=sub(layer,"g",transform=transform)
  for n in seqs:
   d=next(d for d in draw if d["seqno"]==n)
   sub(g,"path",d=pathdata(d),fill=colour(d.get("fill")),stroke=colour(d.get("color")),stroke_width=d.get("width") or 0,stroke_linejoin="miter",fill_rule="evenodd" if d.get("even_odd") else "nonzero")
 def relocate(g,dx,dy):g["cells"]=[move(r,dx,dy) for r in g["cells"]]
 # Replace datacard text at source positions; all added text uses measured
 # bundled glyph advances and a maximum width bounded by the printed frame.
 title="Centauri "+cfg["name"].replace(" (1985)"," 1985").replace(" (2005)"," 2005").replace(" (2012)"," 2012")
 if ast:
  rect(layer,[219.7,43.2,497.8,72.5],"#231f20");label(layer,title,224,65.7,25,"Badloc ICG","white",269)
  rect(layer,[220.5,98,301.5,117.5]);label(layer,"In Service: "+str(year),221.3,105.6,9,width=79);label(layer,"Point Value: "+str(cfg["combatPoints"]),221.3,115.1,9,width=79)
 else:
  rect(layer,[213.7,37.2,497.3 if lcv else 495.2,65.9],"#231f20");label(layer,title,218,59.5,23,"Badloc ICG","white",273)
  rect(layer,[215,91.5,296 if lcv else 301,112.1]);label(layer,("In Svc: " if lcv else "In Service: ")+str(year),216,99.75,9,width=82);label(layer,"Point Value: "+str(cfg["combatPoints"]),216,109.75,9,width=82)
 if lcv:
  armed=bool(c["weaponMounts"])
  # Keep one diagram only. The repeated printed diagrams are not a group purchase.
  rect(layer,[18,150,101,205]);rect(layer,[18,210,597,640])
  if armed:paste([20,443,87,497],0,-291)
  else:paste([18,152,85,200],0,0)
  r=[130,416,298,592] if armed else [130,220,298,358]
  dx=90;dy=-120 if armed else 80
  paste(r,dx,dy)
  paste([23,536,121,624] if armed else [23,263,121,351],0,-273 if armed else 0)
  for g in groups:relocate(g,dx,dy);g["section"]="primary"
  if not armed:rect(layer,[501,68,595,142])
  notes.append("Exactly one left source diagram, translated without scaling; duplicate diagrams removed; source Engravers Q/R/S/T/a restored to 1/2/3/4/A.")
 elif not ast:
  rect(layer,[504,491,603,762]);rect(layer,[215,122,301,131]);label(layer,"Jump Delay: "+("40 Turns" if capit else "N/A"),216,128.75,7.2,width=82)
  rect(layer,[21.8,307.4,102.9,315.8]);label(layer,"13-14: "+("Jump Engine" if capit else "Cargo"),23,313.6,6.75,width=78)
  # Only the active weapon card remains. Keep the icon key and source arc glyphs.
  if capit:
   rect(layer,[504.7,80,594.8,137.3])
   paste([504.7,137.3,594.8,196.4],0,-57.3)
   rect(layer,[504.7,137.3,595.1,197.4])
   sub(layer,"line",x1=504.7,y1=137.2,x2=594.7,y2=137.2,stroke="#231f20",stroke_width=.65)
   for no,oldr,src_r in [(1,[287,210,314,250],[545.5,582.2,562.5,616.5]),(2,[141,491,182,518],[514.9,635.8,549.1,652.8]),(3,[419,491,465,518],[558.9,635.8,593.1,652.8])]:
    g=next(g for g in groups if g["name"]=="Light Particle Beam #"+str(no));og=sourcegroups[g["group"]];ob,nb=box(og["cells"]),box(g["cells"]);dx,dy=nb[0]-ob[0],nb[1]-ob[1]
    restore(oldr);vector_copy({1:[4,6,7,8,9],2:[1438,1440,1441,1442,1443],3:[1444,1446,1447,1448,1449]}[no],f"translate({dx} {dy})");g["section"]=["forward","port","starboard"][no-1]
   # Rotate the actual jump icon clockwise so its 4x3 physical cells fit
   # within the G/H bay area without covering the primary structure.
   restore([219,480,385,520])
   r=[538.8,677.9,570.5,742.1];cx,cy=554.625,710.0;tx,ty=300.5,498.0
   def rot(q):return [tx-(q[3]-cy),ty+(q[0]-cx),tx-(q[1]-cy),ty+(q[2]-cx)]
   vector_copy(list(range(1482,1508))+list(range(1508,1527,2)),f"translate({tx} {ty}) rotate(90) translate({-cx} {-cy})")
   jump=next(g for g in groups if g["name"]=="Jump Engine");jump["cells"]=[rot(r) for r in sourcegroups[jump["group"]]["cells"]];jump["section"]="primary";jump["printedRating"]=3
   sub(layer,"circle",cx=254,cy=498,r=6.6,fill="white",stroke="#231f20",stroke_width=1.2);label(layer,"4",254,501.4,10,"Engravers Gothic BT",centre=True)
   sub(layer,"path",d="M347 491.3L353.7 498L347 504.7L340.3 498Z",fill="white",stroke="#231f20",stroke_width=1.2);label(layer,"3",347,501.3,9,"Engravers Gothic BT",centre=True)
   notes.append("Capit jump engine: twelve exact source cells rotated clockwise 90 degrees; printed armour 4 and power 3 (corrected prior candidate 5); G/H removed. Original numbered arc glyphs retained.")
  else:rect(layer,[504.7,137.3,595.1,197.4]);sub(layer,"line",x1=504.7,y1=137.2,x2=594.7,y2=137.2,stroke="#231f20",stroke_width=.65);notes.append("Armus: retain all eight printed cargo holds; inactive conversion panel and Light Particle Beam card removed.")
 else:
  rect(layer,[494,396,593,759]);rect(layer,[363.7,163,499,232])
  # Fill the source's three empty armour circles; do not draw new circles.
  for x,y in [(297.7,703.6),(167.9,727.5),(428.6,727.5)]:label(layer,"3" if year==1985 else "4",x,y+3.2,11,"Engravers Gothic BT",centre=True)
  if year>=2005:
   # Source refit 1–3: same arc/number/armour, replace only weapon outline.
   for no,oldr,sr in [(1,[286.4,263.1,309.1,300.5],[535.6,442.9,552.4,477]),(2,[156.4,368.5,179.1,405.9],[519.7,485.6,536.6,519.7]),(3,[417.1,368.5,439.8,405.9],[552.3,485.6,569.1,519.7])]:
    g=next(g for g in groups if g["name"]=="Light Particle Beam #"+str(no));ob,nb=box(sourcegroups[g["group"]]["cells"]),box(g["cells"])
    restore(oldr)
    if no in (2,3):
     x=150.518 if no==2 else 439.019
     restore([x-.5,363.7,x+8.2,376.8])
    vector_copy({1:[788,790,791],2:[745,747,748],3:[757,759,760]}[no],f"translate({nb[0]-ob[0]} {nb[1]-ob[1]})")
    if no in (2,3):label(layer,str(no),x,373.158,11.2497,"Omni Black")
    g["section"]=["forward","port","starboard"][no-1]
  # Original sensor rating is printed as blank icon on this special sheet:
  # the sensor-refit table supplies the value, separate from the power diamond.
  label(layer,str(cfg["sensorRating"]),277.8,538.8,10,"Engravers Gothic BT",centre=True)
  if year==2012:
   for no,oldr,sr,sec in [(4,[145,439.7,182.4,462.5],[503.8,666.6,537.9,683.4],"port"),(5,[413.4,439.7,450.8,462.5],[550.4,666.6,584.5,683.4],"starboard")]:
    g=next(g for g in groups if g["name"]=="Light Particle Beam #"+str(no));ob,nb=box(sourcegroups[g["group"]]["cells"]),box(g["cells"]);restore(oldr)
    x=145.559 if no==4 else 443.786
    restore([x-.5,459.5,x+8.3,472.7])
    vector_copy({4:[776,778,779],5:[780,782,783]}[no],f"translate({nb[0]-ob[0]} {nb[1]-ob[1]})")
    label(layer,str(no),x,469.094,11.2497,"Omni Black");g["section"]=sec
   # The original side circles are armour 2; the replacement card prints 3.
   for x in [168.25,428.95]:
    rect(layer,[x-3.8,470.1,x+3.8,480.9]);label(layer,"3",x,478.2,11,"Engravers Gothic BT",centre=True)
   # The two paired source panels contain their own numbered arcs and armour.
   for nums,oldr,sr,sec in [([6,7],[268,318.6,333,365.5],[499,600.4,589,650.1],"forward"),([8,9],[265.8,711,345,754],[499,703.1,589,751.4],"aft")]:
    g=next(g for g in groups if g["name"]=="Light Particle Beam #"+str(nums[0]));ob,nb=box(sourcegroups[g["group"]]["cells"]),box(g["cells"])
    shift=5.5 if sec=="forward" else 0
    restore(oldr);paste(sr,nb[0]-ob[0],nb[1]-ob[1]+shift)
    for n in nums:
     g=next(g for g in groups if g["name"]=="Light Particle Beam #"+str(n));g["section"]=sec;relocate(g,0,shift)
  if year==1985:rect(layer,[506.5,145.7,592.2,202.8]);sub(layer,"line",x1=506.5,y1=145.6,x2=591.6,y2=145.6,stroke="#231f20",stroke_width=.65)
  elif year==2012:
   rect(layer,[506.5,90.5,592.2,145.7]);paste([506.5,145.7,592.2,202.3],0,-55.2);rect(layer,[506.5,145.8,592.2,203.1]);sub(layer,"line",x1=506.5,y1=145.6,x2=591.6,y2=145.6,stroke="#231f20",stroke_width=.65)
  notes.append("Asturias: cumulative refit panels, source armour and sensor table applied; original hull silhouette restored from exact vector path; date-dependent deployment not inferred from refit date.")
 # Canonical-format data from the active printed configuration.
 systems=[];mounts=[];cargo=[];ordinary=[];bays=[]
 arcs={a["number"]:a["arc"] for a in c["weaponMounts"]}
 for g in groups:
  n=g["name"];sec=g["section"];r=g["printedRating"];g["armour"]=g["armour"] if g["armour"] is not None else 0
  if sec=="small-craft":
   k=key(n);bs=[{"id":k+":"+str(i+1),"rect":a} for i,a in enumerate(g["cells"])]
   if n.startswith("cargo shuttle"):cargo.append(dict(id=k,boxes=len(bs),rows=[len(bs)],damageBoxes=bs))
   else:ordinary.append(bs)
   continue
  need(sec in ("forward","port","starboard","aft","primary"),"Unmapped physical section "+n)
  if "#" in n:
   num=int(n.rsplit("#",1)[1]);wid={"Twin Array":"twin-array","Particle Projector":"particle-projector","Light Particle Beam":"light-particle-beam"}[n.rsplit(" #",1)[0]]
   a=arcs[num];mid="weapon_"+str(num);systems.append(system(g,mid,"weapon",sec,mountNumber=num,weaponCardId=wid));mounts.append(dict(id=mid,mountNumber=num,weaponId=wid,section=sec,armour=g["armour"],damageBoxes=len(g["cells"]),arc={k:a[k] for k in ["start","end","coverageDegrees"]}|{"verified":True,"orientation":"source-verified","source":"Original SCS numbered sector, vector sequence "+str(a["sourcePath"])}))
  elif n=="Structure" or n.endswith("Structure"):systems.append(system(g,"primary_structure" if lcv else key(n),"structure",sec))
  elif n.startswith("Cargo"):systems.append(system(g,key(n) if n!="Cargo" else "cargo_primary","cargo",sec,transferRate=r))
  elif g["ratingMeaning"]=="thrust":systems.append(system(g,key(n),"thruster",sec,iconValue=r,thrustSection=sec))
  elif n in ("Sensors","Control"):systems.append(system(g,"control" if lcv else "sensors","control" if lcv else "sensor",sec,iconValue=r,sensorStrength=r,powerRequired=1 if lcv else 3 if ast else 2))
  elif n in ("Engine","Drive"):systems.append(system(g,key(n),"drive" if lcv else "engine",sec,iconValue=r))
  elif n=="Reactor":systems.append(system(g,"reactor","reactor",sec))
  elif n=="C & C":systems.append(system(g,"command","command",sec))
  elif n=="Jump Engine":systems.append(system(g,"jump_primary_centre","jump-engine",sec,powerRequired=r))
  elif n.endswith("Hangar"):
   k="hangar" if sec=="primary" else "hangar_"+sec;systems.append(system(g,k,"hangar",sec,iconValue=r));capacity=len(g["cells"])
   b=dict(systemId=k,section=sec,capacity=capacity,launchRate=r,fighters=(6 if sec=="primary" else 12) if ast else 0,shuttles=3 if ast and sec=="primary" else 0,cargoFlyers=0 if ast else 3)
   bays.append(b)
  else:raise ValueError("Unmapped group "+n)
 # Aft engine in Armus/Capit is explicitly in the aft chart.
 def token(t):
  return {"Structure":"primary_structure","PRIMARY Hit":"primary","C & C":"command","Port/Stb Structure":"side_structure","Port/Stb Thrust":"side_thrust","Port/Stb Hangar":"hangar","Primary Hangar":"hangar","Jump Engine":"jump_drive","Cargo/Jump Engine":"jump_drive" if capit else "cargo"}.get(t,key(t))
 tables=common["hitCharts"];tables={"primary":tables["armed" if mounts else "unarmed"]} if lcv else tables
 charts={};overrides={}
 for sec,table in tables.items():
  for s in (["port","starboard"] if sec=="side" else [sec]):
   charts[s]=[];overrides[s]={}
   physical=[x for x in systems if x["section"]==s]
   for lo,hi,t in table:
    k=token(t);charts[s].append([lo,hi,k])
    if k=="primary":continue
    if k.endswith("_structure"):matches=[x["id"] for x in physical if x["kind"]=="structure"]
    elif k in ("retro_thrust","main_thrust","side_thrust"):matches=[x["id"] for x in physical if x["kind"]=="thruster"]
    elif k=="particle_weapon" or k=="twin_array":matches=[x["id"] for x in physical if x["kind"]=="weapon"]
    elif k=="jump_drive":matches=[x["id"] for x in physical if x["kind"]=="jump-engine"]
    elif k in ("cargo","hangar"):matches=[x["id"] for x in physical if x["kind"]==k]
    else:matches=[x["id"] for x in physical if x["id"]==k]
    need(matches,"No physical chart candidate "+s+"/"+k);overrides[s][k]=matches
   need([v for a,b,k in charts[s] for v in range(a,b+1)]==list(range(1,21)),"Incomplete d20 table")
 tc,cost=turn(common["turnCost"]);td,delay=turn(common["turnDelay"]);ef,et=map(int,common["engineEfficiency"].split("/"))
 f,side=common["defence"];sensor=next(s["iconValue"] for s in systems if s["kind"] in ("control","sensor"))
 hangar=dict(fighters=30 if ast else 0,shuttles=len(ordinary))
 if bays:hangar["bays"]=bays
 if cargo:hangar.update(cargoFlyers=len(cargo),cargoFlyerProfile="centauri-cargo-shuttle-11-thrust4",cargoFlyerDamageBoxes=11)
 if ordinary:hangar.update(shuttleThrust=3,shuttleArmour=0,shuttleDamageBoxes=9,shuttleDefence=[10,11])
 count=collections.Counter(m["weaponId"] for m in mounts);hullboxes=sum(s["boxes"] for s in systems);cargoboxes=sum(s["boxes"] for s in cargo);ordinaryboxes=sum(map(len,ordinary))
 expected=sum(len(g["cells"]) for g in groups);need(hullboxes+cargoboxes+ordinaryboxes==expected,"Active partition mismatch")
 allcells=[r for g in groups for r in g["cells"]];need(len(set(tuple(r) for r in allcells))==len(allcells),"Duplicate active cell")
 for r in allcells:need(0<=r[0]<r[2]<=612 and 0<=r[1]<r[3]<=792,"Cell outside sheet")
 for i,r in enumerate(allcells):
  need(not any(min(r[2],s[2])-max(r[0],s[0])>.2 and min(r[3],s[3])-max(r[1],s[1])>.2 for s in allcells[i+1:]),"Overlapping active rectangles")
 record=dict(schemaVersion=2,id=id,name=cfg["name"],faction="Centauri Republic",dataRevision=1,selectable=False,automaticCombatReady=False,modelDeferred=True,source=c["source"]|{"publication":c["source"]["archiveMember"].split("/")[0],"classification":"official-aog"},serviceYear=year,combatPoints=cfg["combatPoints"],**{"class":"lcv" if lcv else "capital"},rammingFactor=common["rammingFactor"],jumpDelay=common["jumpDelay"] if ast else cfg["jumpDelay"],initiativeBonus=common["initiative"],extraPower=common["extraPower"],sensorStrength=sensor,engineEfficiency={"power":ef,"thrust":et},accelerationCost=common["accelDecelThrust"],pivotCost=common["pivot"],rollCost=common["roll"],turnCostRatio=tc,turnDelayRatio=td,turnCost=cost,turnDelay=delay,defence=dict(forward=f,aft=f,port=side,starboard=side),shuttles=len(ordinary),hangarRate=sum(b["launchRate"] for b in bays),hangar=hangar,fighterComplement=[],weapons=[{"id":w,"mounts":n} for w,n in count.items()],weaponMounts=sorted(mounts,key=lambda m:m["mountNumber"]),scs={"sections":["primary"] if lcv else ["forward","port","starboard","aft","primary"],"systems":systems,**({"cargoFlyerTracks":cargo} if cargo else {})},hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks={"ordinaryShuttles":ordinary},damageDiagram={"totalBoxes":hullboxes,"cargoFlyerBoxes":cargoboxes,"smallCraftBoxes":ordinaryboxes,"sourceSha256":digest,"status":"source-vector-reconstruction-draft","verifiedIndividualBoxes":True,"verifiedArmour":True},scsImage="/images/"+id+"-v1-schematic.svg")
 if lcv:record["atmosphericCapable"]=True
 if ast:
  record["variantOf"]="centauri-astur-v2-2e-wcr";record["deployment"]="Unique/Rare after Y2002/Uncommon after Y2008";record["servicePeriod"]={"start":year,"end":2004 if year==1985 else 2011 if year==2005 else None}
  if year!=1985:record["historicalRefitOf"]="centauri-asturias-v1-2e-v6"
 dest=out/id;dest.mkdir(parents=True,exist_ok=False)
 svg=ET.tostring(root,encoding="utf-8",xml_declaration=True)
 static,outline=scs.outline_positioned_text(svg,ROOT/"public/fonts")
 (dest/"ship.json").write_text(json.dumps(record,indent=2)+"\n")
 (dest/(id+"-live.svg")).write_bytes(svg);(dest/(id+"-v1-schematic.svg")).write_bytes(static)
 (dest/"source-render.png").write_bytes(p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).tobytes("png"))
 (dest/"geometry-review.json").write_text(json.dumps(dict(id=id,sourceSha256=digest,cells=expected,hullCells=hullboxes,cargoCells=cargoboxes,ordinaryCells=ordinaryboxes,mounts=len(mounts),copies=copies,notes=notes,fontOutlines=outline,artworkAcceptance="pending",registrationAllowed=False),indent=2)+"\n")
 print(id,expected,"active cells;",len(mounts),"mounts;",outline["outlinedGlyphs"],"actual-font glyph definitions",flush=True)
 doc.close()
out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=False)
with zipfile.ZipFile(sys.argv[1]) as src,zipfile.ZipFile(sys.argv[2]) as art:
 for id,stem in IDS.items():main(id,stem,src,art,out)
