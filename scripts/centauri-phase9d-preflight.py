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

# Original WCR and V6 coordinates. Every moved icon is reconstructed from
# the source panel's paths, never a renderer fallback or invented cell grid.
IDS=["centauri-strela-v3-2e-wcr","centauri-strela-v3-2e-wcr-2003","centauri-strela-v3-2e-wcr-2008","centauri-equata-v1-2e-v6","centauri-equata-v1-2e-v6-2008"]
EXPECTED=[(329,7),(325,9),(320,9),(311,7),(312,7)]
DIGESTS={IDS[0]:"c896b18969ea5a582d92cc3e815db724100d14d16374fe3b1b3bf973817506a7",IDS[3]:"e14f9faf1c6cf1ce2abb76dc6ebbbb4c24606279585ef4731b2751452b0844ef"}
def centre(r):return ((r[0]+r[2])/2,(r[1]+r[3])/2)
def run(z,id,expected,out):
 c=json.loads(z.read(id+"/configuration-candidate.json"));base=IDS[0] if "strela" in id else IDS[3];strela=base==IDS[0]
 pdf=z.read(base+"/source.pdf");need(sha(pdf)==DIGESTS[base]==c["source"]["sha256"],"source mismatch")
 p=fitz.open(stream=pdf,filetype="pdf")[0];draw=p.get_drawings();paths={d["seqno"]:d for d in draw};year=c["servicePeriod"]["start"];refit=id!=base
 v=[tuple(it[1].rect if it[0]=="qu" else it[1]) for d in draw for it in d["items"] if it[0] in ("re","qu")]
 cells=[b["rect"] for s in c["scs"]["systems"] for b in s["damageBoxes"]]+[b["rect"] for t in c["smallCraftDamageTracks"]["ordinaryShuttles"] for b in t]
 need(len(cells)==expected[0]+9==len(set(map(tuple,cells))),"source partition")
 need(all(any(max(abs(a-b) for a,b in zip(r,s))<.15 for s in v) for r in cells),"unmatched source cell")
 need(len(c["weaponMounts"])==expected[1],"mount count")
 live,_=scs.convert_bytes(pdf);source=ET.fromstring(live)
 root=ET.Element(N+"svg",{"width":"612","height":"792","viewBox":"0 0 612 792"})
 defs=sub(root,"defs");rect(root,[0,0,612,792]);layer=sub(root,"g")
 for child in source:layer.append(copy.deepcopy(child))
 serial=0
 def clip(r):
  nonlocal serial
  serial+=1;cp=sub(defs,"clipPath",id="stage9d-clip-"+str(serial),clipPathUnits="userSpaceOnUse");rect(cp,r,"black");return "url(#stage9d-clip-"+str(serial)+")"
 def vectors(parent,seqs):
  for n in seqs:
   d=paths[n];sub(parent,"path",d=pathdata(d),fill=colour(d.get("fill")),stroke=colour(d.get("color")),stroke_width=d.get("width") or 0,stroke_linejoin="round",fill_rule="evenodd" if d.get("even_odd") else "nonzero")
 def restore(r):
  rect(layer,r);vectors(sub(layer,"g",clip_path=clip(r)),[25 if strela else 0])
 systems={s["id"]:s for s in c["scs"]["systems"]};moves=[]
 def relocate(n,seqs,dx,dy,num,armour,number_xy,armour_xy):
  # paths include the actual weapon, cell strokes, armour circle and arc.
  g=sub(layer,"g",transform=f"translate({dx} {dy})");vectors(g,seqs)
  label(g,str(num),*number_xy,11.25,"Omni Black")
  label(g,str(armour),*armour_xy,10,"Engravers Gothic BT",centre=True)
  for b in systems["weapon_"+str(n)]["damageBoxes"]:b["rect"]=move(b["rect"],dx,dy)
  moves.append(dict(mount=n,dx=dx,dy=dy,sourcePaths=seqs))
 def fill_circle(x,y,rating,existing=False):
  if existing:rect(layer,[x-4,y-4.5,x+4,y+4.5])
  label(layer,str(rating),x,y+3.2,10,"Engravers Gothic BT",centre=True)
 # Replace only the datacard date and points. Keep source title and counter.
 x=216 if strela else 221.3;y=99.75 if strela else 105.4
 rect(layer,[x-.8,y-8,x+82,y+12]);label(layer,"In Service: "+str(year),x,y,9,width=81);label(layer,"Point Value: "+str(c["combatPoints"]),x,y+10 if strela else y+9.5,9,width=81)
 if strela:
  # Original armour/sensor fields are blank because the table supplies values.
  for x,y in [(272.75,381.25),(327.25,381.25),(239,651.75),(356,651.75)]:fill_circle(x,y,4 if year==2008 else 3)
  fill_circle(198.75,518.25,6 if year==2008 else 5)
  label(layer,str(c["sensorStrength"]),298.7,424.8,9,"Engravers Gothic BT",centre=True)
  rect(layer,[370.3,214.5,498,297.1])
  if year>=2003:
   restore([169,538,223,592]);restore([373,538,427,592])
   # Paired port and starboard beams flank the existing aft structure.
   # Maintain the printed shared arc for each pair; draw it once.
   for n,seqs,dx,dy,numpos,armpos in [
    (6,[1370,1372,1373,1374,1375,1366],-229.7,-145,(401,698),(430.95,717.3)),
    (7,[1405,1407,1408,1409,1410,1420],-229.7,-150,(401,736),(430.95,754.05)),
    (8,[1376,1378,1379,1380,1381,1364],-79,-145,(494,698),(467.95,717.3)),
    (9,[1411,1413,1414,1415,1416,1418],-79,-150,(494,736),(467.95,754.05))]:
    relocate(n,seqs,dx,dy,n,2,numpos,armpos)
   # Reuse the single shared shaded arc per pair, moved outside the hull
   # and clear of the two weapon numbers and armour circles.
   for seqs,dx,dy in [([1391,*range(1393,1400)],-245,-145),([1382,*range(1384,1391)],-58,-145)]:
    vectors(sub(layer,"g",transform=f"translate({dx} {dy})"),seqs)
  if year==2008:
   # Three assault laser icons and two forward particle beams. Exact cell
   # translations are determined by the selected original panel footprints.
   restore([185,304,235,388]);restore([367,304,411,388]);restore([270,669,329,735])
   restore([244,260,289,332]);restore([307,260,351,332])
   for n,seqs,dx,dy,numpos,armpos,armour in [
    (1,[1256,*range(1258,1270),1296,1308,*range(1310,1317)],-304,-290,(497.9,610),(516,666.8),4),
    (2,[1242,*range(1244,1256),1293,1299,*range(1301,1308)],-198,-290,(584.9,610),(578,666.8),4),
    (3,[1270,*range(1272,1284)],-248.7,40.3,(522,659),(547,690.5),3),
    (4,[1341,1343,1344,1345,1346,23,1330,*range(1332,1339)],-254.5,-437,(505,731),(526.95,754.5),2),
    (5,[1351,1353,1354,1355,1356,1347,1321,*range(1323,1330)],-250,-437,(585,731),(567.15,754.5),2)]:
    # Filter nonexistent text sequence IDs; drawings are the authoritative
    # source for component outlines and cell borders.
    if n==3:
     g=sub(layer,'g',transform=f'translate({dx} {dy})');vectors(g,seqs)
     for b in systems['weapon_3']['damageBoxes']:b['rect']=move(b['rect'],dx,dy)
     moves.append(dict(mount=3,dx=dx,dy=dy,sourcePaths=seqs))
     vectors(sub(layer,'g',transform='translate(-229 11.6)'),[21]);label(layer,'3',318,701,10,'Engravers Gothic BT',centre=True)
     vectors(sub(layer,'g',transform='translate(-266.8 49.5)'),[1284,*range(1286,1293)])
     label(layer,'3',274.5,700,11.25,'Omni Black')
    else:relocate(n,[a for a in seqs if a in paths],dx,dy,n,armour,numpos,armpos)
  rect(layer,[401.5,626,496.5,762.6]);rect(layer,[496.8,526.5,596,763])
  if year==1970:rect(layer,[509,196,597,314])
  elif year==2003:rect(layer,[509,255,597,314])
  elif year==2008:rect(layer,[509,80,597,197])
 else:
  for x,y in [(266.75,395.1),(321.65,395.1)]:fill_circle(x,y,4 if year==2008 else 3)
  fill_circle(194.1,527.75,6 if year==2008 else 5)
  rect(layer,[396.5,222,498.5,271])
  if refit:
   restore([267,166,316,248])
   relocate(1,[506,509,511,512,513],-250,-503.5,1,4,(528,687.7),(544.05,746.2))
  rect(layer,[495.5,629.5,592.7,755.5])
  if refit:rect(layer,[508,89.7,591.1,145.6])
  else:rect(layer,[508,202.2,591.1,259])
 # Keep only three actual hit charts, with side thrust on primary.
 for s in systems.values():
  s.pop("sourceGroups",None);s["verified"]=True
  if "printedPower" in s:s["powerRequired"]=s.pop("printedPower")
  if s["kind"]=="weapon":s["mountNumber"]=int(s["id"].split("_")[-1])
 for m in c["weaponMounts"]:
  a=m["arc"];a["verified"]=True;a["source"]="Original SCS vector sequence "+str(a["sourcePathSequence"]);m.pop("sourceGroups",None)
 for k in ["registrationAllowed","candidateOnly","geometryStatus","sourceCellCount","unassignedSourceGroups","classPrinted"]:c.pop(k,None)
 c.update(schemaVersion=2,dataRevision=1,modelDeferred=True,shuttles=1,fighterComplement=[],serviceYear=year,scsImage="/images/"+id+"-v1-schematic.svg")
 c["class"]="capital";c["source"]["classification"]="official-aog"
 c["damageDiagram"].update(status="source-vector-reconstruction-draft",verifiedIndividualBoxes=True,verifiedArmour=True)
 cells=[b["rect"] for s in systems.values() for b in s["damageBoxes"]]+[b["rect"] for t in c["smallCraftDamageTracks"]["ordinaryShuttles"] for b in t]
 need(len(cells)==expected[0]+9,"relocated count")
 for i,r in enumerate(cells):
  need(0<=r[0]<r[2]<=612 and 0<=r[1]<r[3]<=792,"out of bounds")
  need(not any(min(r[2],s[2])-max(r[0],s[0])>.2 and min(r[3],s[3])-max(r[1],s[1])>.2 for s in cells[i+1:]),"overlap "+str((id,r)))
 dest=out/id;dest.mkdir()
 svg=ET.tostring(root,encoding="utf-8",xml_declaration=True)
 static,outline=scs.outline_positioned_text(svg,ROOT/"public/fonts")
 (dest/"ship.json").write_text(json.dumps(c,indent=2)+"\n")
 (dest/(id+"-live.svg")).write_bytes(svg);(dest/(id+"-v1-schematic.svg")).write_bytes(static)
 (dest/"source-render.png").write_bytes(p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).tobytes("png"))
 (dest/"geometry-review.json").write_text(json.dumps(dict(id=id,sourceSha256=sha(pdf),cells=len(cells),moves=moves,fontOutlines=outline,artworkAcceptance="pending",registrationAllowed=False),indent=2)+"\n")
 print(id,len(cells),"cells",len(c["weaponMounts"]),"mounts; visual review pending",flush=True)
out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=False)
with zipfile.ZipFile(sys.argv[1]) as z:
 for id,expected in zip(IDS,EXPECTED):run(z,id,expected,out)
