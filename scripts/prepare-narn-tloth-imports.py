"""Source-reviewed T'Loth family bundles. No runtime registration here.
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
def data(k):
 t=k=='tloth'; r=k=='trann'; n=k=='tnarr'
 w='medium-pulse-cannon' if r else 'heavy-plasma-cannon'; light='light-plasma-cannon' if n else 'light-pulse-cannon'
 return [
 W(7 if r else 6,1,w,'port',5 if r else 4),W(11 if r else 10,2,w,'port',5 if r else 4),
 W(6 if r else 7,3,w,'starboard',5 if r else 4),W(10 if r else 11,4,w,'starboard',5 if r else 4),
 W(2 if n else 1,5,light,'forward',2),W(1 if n else 2,6,light,'forward',2),
 W(12 if n else 14,9 if n else 7,'twin-array' if n else light,'port',2),
 W(13 if n else 12,10 if n else 8,'twin-array' if n else light,'starboard',2),
 W(40 if t else 28,7 if n else 9,light,'aft',2),W(41 if t else 29,8 if n else 10,light,'aft',2),
 S(3 if t else 4,'forward_structure','structure','forward',4),
 S(8,'retro_thrust_port','thruster','forward',4,4),S(9,'retro_thrust_starboard','thruster','forward',4,4),
 S(14 if n else 13,'reactor','reactor','primary',5),S(15,'jump_aft_centre','jump-engine','primary',5,None,3),
 S(19 if t else 16 if r else 18,'sensors','sensor','primary',5,8 if r else 7,4 if r else 3),
 S(18 if t else 19 if r else 20,'hangar','hangar','primary',5,12),
 S(20 if not n else 19,'primary_structure','structure','primary',5),S(21,'command','command','primary',5),S(22,'engine','engine','primary',5,12),
 S(17 if r else 16,'port_thrust','thruster','port',4,4),S(18 if r else 17,'starboard_thrust','thruster','starboard',4,4),
 S(23,'port_structure','structure','port',4),S(24,'starboard_structure','structure','starboard',4),
 S(30 if t else 26,'aft_structure','structure','aft',4),
 S(29 if t else 25,'main_thrust_port_1','thruster','aft',4,3),S(31 if t else 27,'main_thrust_starboard_1','thruster','aft',4,3),
 S(42 if t else 30,'main_thrust_port_2','thruster','aft',4,3),S(43 if t else 31,'main_thrust_starboard_2','thruster','aft',4,3)]
def chart(pairs):
 lo=1;out=[]
 for hi,token in pairs:out.append([lo,hi,token]);lo=hi+1
 assert lo==21
 return out
specs=[
 ('tloth',"T'Loth Assault Cruiser","t'loth assault cruiser",3,'SF','Ships of the Fleet','d3a76c4040dd9b2abe0263ff883e164d2487222195d319b0f26958dc8421aca3',2241,500,0,12,12,535,None),
 ('trann',"T'Rann Heavy Carrier","t'rann heavy carrier",2,'SF','Ships of the Fleet','45d3614e3eadb45a520a392b4f6857821b89cd7f241f64197e9a674a39f8b6b9',2247,575,2,24,0,530,'Uncommon'),
 ('tnarr',"T'Narr Early Cruiser","t'narr early cruiser",2,'SF2','SOTF2 non-CD','b09680a64c2cfd8b6eb8ce649b7361059fedcbea5576367aa3123fb03c188772',2211,500,0,12,0,527,'Common')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,version,edition,pub,digest,year,points,extra,fighters,assault,count,deployment) in enumerate(specs):
  member=f'Narn (official)/{pub}/narn {stem}.pdf'; pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v{version}-2e-{edition.lower()}'; d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0]; groups=group_cells(page); txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert f'{fighters} Fighters' in txt and (not assault or '12 Assault Shuttles' in txt)
   assert len(groups)==(43 if assault else 31)
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{i+1}',rect=list(c)) for i,c in enumerate(groups[g])]
   for g,id,kind,sec,arm,icon,power,w,n in data(key):
    track=boxes(g,id);rows=[];ys=[]
    for b in track:
     y=b['rect'][1]
     if not ys or abs(ys[-1]-y)>.04:rows.append(1);ys.append(y)
     else:rows[-1]+=1
    s=dict(id=id,kind=kind,section=sec,armour=arm,verified=True,boxes=len(track),rows=rows,damageBoxes=track)
    if icon is not None:s['iconValue']=icon
    if power is not None:s['powerRequired']=power
    if kind=='sensor':s['sensorStrength']=icon
    if w:
     s.update(weaponCardId=w,mountNumber=n)
     # Source arc glyphs: narrow fore-side fans for 1–4, half-plane for 5–10.
     start,end=(300,0) if n in (1,2) else (0,60) if n in (3,4) else (270,90) if n in (5,6) else (180,0) if sec=='port' else (0,180) if sec=='starboard' else (90,270)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version {version}: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([4,5] if assault else [3,5])]
   armed=[boxes(g,f'tkhar_{j+1}') for j,g in enumerate([25,26,27,28,32,33,34,35,36,37,38,39])] if assault else []
   assert used==set(groups) and all(len(t)==8 for t in ordinary+armed)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==29 and len(mounts)==10
   hangar=next(s for s in systems if s['kind']=='hangar');assert hangar['boxes']==fighters+assault+2
   sideweapon='medium_pulse_cannon' if key=='trann' else 'heavy_plasma_cannon';light='light_plasma_cannon' if key=='tnarr' else 'light_pulse_cannon'
   side=chart([(4,'side_thrust'),(7,sideweapon),(9,'twin_array' if key=='tnarr' else light),(18,'side_structure'),(20,'primary')])
   charts=dict(forward=chart([(5,'retro_thrust'),(8,light),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart([(10,'main_thrust'),(12,light),(18,'aft_structure'),(20,'primary')]),primary=chart([(9,'primary_structure'),(10,'jump_engine'),(12,'sensors'),(14,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=[sec+'_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and all(any(s['id']==x for s in systems) for x in ids)
     overrides[sec][token]=ids
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'capital'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — {pub}',revision=f'Version {version}: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=270,jumpDelay=20,initiativeBonus=0,extraPower=extra,sensorStrength=8 if key=='trann' else 7,engineEfficiency=dict(power=3,thrust=1),accelerationCost=4,pivotCost=[2,2],rollCost=[3,3],turnCost=[math.ceil(i*2/3) for i in range(1,13)],turnDelay=list(range(1,13)),turnCostRatio=dict(numerator=2,denominator=3),turnDelayRatio=dict(numerator=1,denominator=1),defence=dict(forward=16,aft=16,port=18,starboard=18),shuttles=2,hangarRate=12,hangar=dict(fighters=fighters,shuttles=2,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=16+8*assault),scsImage=f'/images/narn-{key}-v{version}-schematic.svg',selectable=False,automaticCombatReady=False)
   if deployment:h.update(variantOf='narn-tloth-v3-2e-sf',deployment=deployment)
   if assault:
    h.update(assaultShip=True,marineComplement=4,assaultShuttleComplement=dict(id='narn-tkhar-assault-shuttle',capacity=12,combatPointsEach=30,damageBoxesEach=8))
    h['hangar']['assaultShuttles']=12; h['smallCraftDamageTracks']['assaultShuttles']=armed
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version {version}: 2E/{edition} {name} reopened and visually reviewed. Exact source digest; compared printed cost, service, capital class, ramming, jump, manoeuvring, defence, power, sensor, hangar, weapon cards and mount numbers, hit charts, armour and all {count} hull and {16+8*assault} small craft cells. All cells assigned once to original PDF vector geometry. Normalised source arc glyphs: narrow port/starboard forward fans and half-plane light weapon arcs. Existing converter generates static and editable SVG from 612 x 792 source. Printed {fighters} fighters and two eight-box shuttles. No model or live battle acceptance asserted.'
   if assault:review+=' Twelve T\'Khar assault shuttles (30 CP, 7 thrust, 2 armour, 9/9 defence, +2 offence, +9 initiative, eight boxes, one 1d6+5 particle gun). Four inherent Marines and assault designation from Compendium Purchasing Breaching Pods and Marines; shuttle ramming 8+2 from Kitchen Sink 9.6.'
   if deployment:review+=f' Printed T\'Loth variant ({deployment}) retained.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v{version}-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and {16+8*assault} small craft boxes')
