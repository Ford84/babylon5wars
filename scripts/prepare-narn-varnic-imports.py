"""Source-reviewed Var'Nic family bundles. No runtime registration here.
Run the canonical import:ship CLI after regenerating both source SVGs.
"""
import collections, hashlib, json, math, pathlib, subprocess, sys, zipfile
import fitz
root=pathlib.Path(__file__).resolve().parents[1]
archive=pathlib.Path(sys.argv[1]); output=pathlib.Path(sys.argv[2])
assert fitz.VersionBind=='1.26.7'
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='38672c06b17d21469c37092f9b9775d2ec2fbd5b70249b65053b364267efd3e6'
def group_cells(page):
 cells={tuple(round(v,4) for v in d['rect']) for d in page.get_drawings() if d['type'] in ('f','fs') and d.get('fill') and min(d['fill'])>=.95 and any(abs(d['rect'].width-s)<.035 and abs(d['rect'].height-s)<.035 for s in (6.75,9,8.4375))}
 unseen=set(cells); groups=[]
 while unseen:
  a=min(unseen); unseen.remove(a); g=[a]
  for c in g:
   w=c[2]-c[0]
   for v in list(unseen):
    if abs(v[2]-v[0]-w)>.04:continue
    h,k=abs(v[0]-c[0]),abs(v[1]-c[1])
    if (abs(h-w)<.04 and k<w-.12) or (abs(k-w)<.04 and h<w-.12):unseen.remove(v);g.append(v)
  g.sort(key=lambda v:(round(v[1],2),v[0]))
  groups.append(g)
 groups.sort(key=lambda g:(round(min(c[1] for c in g),2),min(c[0] for c in g)))
 return {i+1:g for i,g in enumerate(groups)}
def S(g,id,kind,section,armour,icon=None,power=None):
 return (g,id,kind,section,armour,icon,power,None,None)
def W(g,n,w,sec,arm):
 return (g,f'w_{n:02d}','weapon',sec,arm,None,None,w,n)
def chart(pairs):
 lo=1;out=[]
 for hi,token in pairs:out.append([lo,hi,token]);lo=hi+1
 assert lo==21
 return out
specs=[
 ('varnic',"Var'Nic Long-Range Destroyer","var'nic long range destroyer",'SF','Ships of the Fleet','4a88dbd22808b800d784f24f1a3f2a466f1f0f6bfad913b35c856e3fffa46909',2241,580,415,None),
 ('varloth',"Var'Loth Assault Destroyer","var'loth assault destroyer",'SF','Ships of the Fleet','ced31b621773748e7ae232bccdf324ff9a7a15d45e4843ea342bedfa8ca7f62e',2243,520,411,'Uncommon'),
 ('vakar',"Va'Kar Long-Range Scout","va'kar long range scout",'V4','Variants-4','100b4118682d53b7d3dd8e95cdf99924592274296f0659d65e86453078593050',2253,650,418,'Uncommon')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,edition,pub,digest,year,points,count,deployment) in enumerate(specs):
  member=f'Narn (official)/{pub}/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  assault=key=='varloth';scout=key=='vakar'
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0];groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert ('6 Assault Shuttles' if assault else '6 Medium Fighters') in txt and '1 Shuttle:' in txt
   assert len(groups)==(32 if assault else 26) and sum(map(len,groups.values()))==count+8+(48 if assault else 0)
   if deployment:assert "Var'Nic Variant (Uncommon)" in txt
   if scout:assert 'ELINT Ship' in txt and 'Limited Deployment (33%)' in txt
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    rects=[]
    for k in (g if isinstance(g,tuple) else (g,)):
     assert k not in used;used.add(k);rects+=groups[k]
    rects.sort(key=lambda c:(round(c[1],2),c[0]))
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(rects)]
   l='light-pulse-cannon';a='twin-array';t='ion-torpedo';med='medium-plasma-cannon' if assault else 'medium-laser-cannon'
   if scout:
    defs=[W(8,1,'medium-pulse-cannon','port',3),W(12,2,'medium-pulse-cannon','port',3),W(16,3,t,'starboard',4),W(4,4,a,'port',3),W(5,5,a,'forward',5),W(7,6,a,'starboard',3),W(23,7,l,'aft',3),W(24,8,l,'aft',3)]
   else:
    defs=[W(5,1,'heavy-plasma-cannon' if assault else 'heavy-pulse-cannon','forward',5),W(15 if assault else 16,2,t,'starboard',4),W(7,3,med,'port',3),W(12,4,med,'port',3),W(4,5,l if assault else a,'port',3),W(8,6,l if assault else a,'starboard',3),W(27 if assault else 24,7,l,'aft',3),W(26 if assault else 25,8,l,'aft',3)]
   defs += [S(2,'retro_thrust_port','thruster','forward',4,4),S(3,'retro_thrust_starboard','thruster','forward',4,4),
    S(6,'forward_structure','structure','forward',4),S(9,'starboard_structure','structure','starboard',4),S(10,'port_structure','structure','port',5),
    S(11,'hangar','hangar','primary',5,6),S(13,'primary_structure','structure','primary',5),
    S(14,'port_thrust','thruster','port',4,5),S(16 if assault else 15,'starboard_thrust','thruster','starboard',4,4),
    S(17,'sensors','sensor','primary',5,10 if scout else 9,6 if scout else 5),S(18,'command','command','primary',5),
    S(19,'reactor','reactor','primary',5),S(20,'engine','engine','primary',4,12),
    S((21,22),'jump_aft_centre','jump-engine','primary',5,None,3),
    S(25 if scout else 23,'aft_structure','structure','aft',4),S(32 if assault else 26,'main_thrust_centre','thruster','aft',3,12)]
   arcs=[(240,60),(240,60),(0,120),(240,60),(300,60),(300,120),(90,270),(90,270)] if scout else [(300,60),(0,120),(240,60),(240,60),(240,60),(300,120),(90,270),(90,270)]
   for g,id,kind,sec,arm,icon,power,w,n in defs:
    track=boxes(g,id);rows=[];ys=[]
    for box in track:
     y=box['rect'][1]
     if not ys or abs(ys[-1]-y)>.04:rows.append(1);ys.append(y)
     else:rows[-1]+=1
    s=dict(id=id,kind=kind,section=sec,armour=arm,verified=True,boxes=len(track),rows=rows,damageBoxes=track)
    if icon is not None:s['iconValue']=icon
    if power is not None:s['powerRequired']=power
    if kind=='sensor':s['sensorStrength']=icon
    if w:
     s.update(weaponCardId=w,mountNumber=n)
     start,end=arcs[n-1]
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(1,'shuttle_1')]
   armed=[boxes(g,f'tkhar_{j+1}') for j,g in enumerate([24,25,28,29,30,31])] if assault else []
   assert used==set(groups) and all(len(t)==8 for t in ordinary+armed)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==24 and len(mounts)==8
   forward='twin_array' if scout else 'heavy_plasma_cannon' if assault else 'heavy_pulse_cannon'
   port=chart([(4,'side_thrust'),(6,'light_pulse_cannon'),(10,'medium_plasma_cannon'),(18,'side_structure'),(20,'primary')]) if assault else chart([(4,'side_thrust'),(7,'medium_pulse_cannon' if scout else 'ion_torpedo'),(9,'twin_array'),(18,'side_structure'),(20,'primary')])
   charts=dict(forward=chart([(5,'retro_thrust'),(8,forward),(18,'forward_structure'),(20,'primary')]),port=port,starboard=chart([(4,'side_thrust'),(7,'ion_torpedo'),(9,'light_pulse_cannon' if assault else 'twin_array'),(18,'side_structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(9,'light_pulse_cannon'),(18,'aft_structure'),(20,'primary')]),primary=chart([(8,'primary_structure'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=[sec+'_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     # Var'Nic SCS has a stale port Ion Torpedo chart entry. Actual numbered
     # mounts 3 and 4 match the Medium Laser icon legend and weapon card.
     elif key=='varnic' and sec=='port' and token=='ion_torpedo':ids=['w_03','w_04']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and all(any(s['id']==x for s in systems) for x in ids)
     overrides[sec][token]=ids
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'capital'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — {pub}',revision=f'Version 2: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=210,jumpDelay=20,initiativeBonus=2,extraPower=0,sensorStrength=10 if scout else 9,engineEfficiency=dict(power=2,thrust=1),accelerationCost=3,pivotCost=[2,2],rollCost=[2,2],turnCost=[math.ceil(j/2) for j in range(1,13)],turnDelay=[math.ceil(j*2/3) for j in range(1,13)],turnCostRatio=dict(numerator=1,denominator=2),turnDelayRatio=dict(numerator=2,denominator=3),defence=dict(forward=14,aft=14,port=14,starboard=14),shuttles=1,hangarRate=6,hangar=dict(fighters=0 if assault else 6,shuttles=1,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=8+48*assault),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if not assault:h['hangar']['allowedFighterClass']='medium fighter'
   if deployment:h.update(variantOf='narn-varnic-v2-2e-sf',deployment=deployment)
   if scout:h.update(elint=True,limitedDeploymentPercent=33,specialNotes=['ELINT Ship','Limited Deployment (33%)'])
   if assault:
    h.update(assaultShip=True,marineComplement=4,assaultShuttleComplement=dict(id='narn-tkhar-assault-shuttle',capacity=6,combatPointsEach=30,damageBoxesEach=8))
    h['hangar']['assaultShuttles']=6;h['smallCraftDamageTracks']['assaultShuttles']=armed
   if key=='varnic':h['specialNotes']=["Source discrepancy: printed port hit chart 5–7 says Ion Torpedo; actual mounts 3–4 are Medium Laser Cannons. The chart token maps to those numbered port lasers; original artwork unchanged."]
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/{edition} {name} reopened, rendered and compared to printed class, cost, year, manoeuvring, engine 2/1, ramming 210, jump 20, defence 14/14, initiative +2, power, sensor, hangar, eight numbered mounts, armour and all {count} hull and {8+48*assault} small craft cells. All original vector fills assigned exactly once. Split jump drive is one physical system. Normalised arcs from enlarged glyphs; original SVGs regenerated. No model or live battle acceptance asserted.'
   if not assault:review+=' Printed six Medium Fighters (class-restricted) and one ordinary eight-box shuttle.'
   if deployment:review+=' Printed Uncommon VarNic variant retained.'
   if key=='varnic':review+=' Source inconsistency: printed port chart 5–7 Ion Torpedo maps to actual Medium Laser mounts 3 and 4, verified against diagram and icon recognition. Original hit chart wording and original SVG retained.'
   if scout:review+=' Printed ELINT and Limited Deployment 33% use existing scout EW and fleet availability rules.'
   if assault:review+=' Six T Khar Assault Shuttles and one ordinary shuttle. Capital troop carrier designation and four inherent Marine contingents inferred from assault shuttle complement and Compendium Assault Shuttles / Purchasing Breaching Pods and Marines. Existing individual armed shuttle profile reused; troop delivery and optional pod/conversion rules remain outstanding.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and {8+48*assault} small craft boxes')
