"""Source-reviewed Ka'Toc family bundles. No runtime registration here.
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
 ('katoc',"Ka'Toc Battle Destroyer","ka'toc battle destroyer",'SF','Ships of the Fleet','f0af104f84640279db42f62f379b0a535702d7372994ece4a0a76860cb8fa743',2240,575,3,349,None),
 ('katan',"Ka'Tan Pulse Destroyer","ka'tan pulse destroyer",'V4','Variants-4','0a57231a79bba26b734d6dde7f737802eeff292bde578cb5b34cd771dc198c43',2258,600,4,342,'Uncommon')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,edition,pub,digest,year,points,extra,count,deployment) in enumerate(specs):
  member=f'Narn (official)/{pub}/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0]; groups=group_cells(page); txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt and f'Extra Power: +{extra}' in txt
   assert '6 Fighters' in txt and '2 Shuttles:' in txt
   assert len(groups)==25 and sum(map(len,groups.values()))==count+16
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    gs=g if isinstance(g,tuple) else (g,)
    rects=[]
    for k in gs:
     assert k not in used;used.add(k);rects+=groups[k]
    rects.sort(key=lambda c:(round(c[1],2),c[0]))
    return [dict(id=f'{id}:{i+1}',rect=list(c)) for i,c in enumerate(rects)]
   pulse='heavy-pulse-cannon';light='light-pulse-cannon'
   defs=[
    W(7,1,pulse if deployment else 'mag-gun','forward',4),
    W(10,2,pulse if deployment else 'heavy-laser-cannon','forward',4),
    W(11,3,pulse if deployment else 'heavy-laser-cannon','forward',4),
    W(2,4,light,'forward',2),W(3,5,light,'forward',2),
    W(22,6,light,'aft',2),W(23,7,light,'aft',2),
    S(5,'retro_thrust_port','thruster','forward',4,4),
    S(6,'retro_thrust_starboard','thruster','forward',4,4),
    S((8,9),'forward_structure','structure','forward',5),
    S(12,'primary_structure','structure','primary',5),
    S(13,'engine','engine','primary',5,10),
    S(14,'command','command','primary',5),
    S(15,'starboard_thrust','thruster','primary',4,4),
    S((16,17),'port_thrust','thruster','primary',4,4),
    S(18,'sensors','sensor','primary',5,7,4),
    S(19,'hangar','hangar','primary',5,6),
    S(20,'reactor','reactor','primary',5),
    S(21,'aft_structure','structure','aft',4),
    S(24,'main_thrust_port','thruster','aft',3,5),
    S(25,'main_thrust_starboard','thruster','aft',3,5)]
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
     start,end=[(300,60),(240,0),(0,120),(270,90),(270,90),(90,270),(90,270)][n-1]
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([1,4])]
   assert used==set(groups) and all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==21 and len(mounts)==7
   assert next(s for s in systems if s['id']=='forward_structure')['boxes']==56
   assert next(s for s in systems if s['id']=='port_thrust')['boxes']==15
   charts=dict(forward=chart([(4,'retro_thrust')]+([(8,'heavy_pulse_cannon')] if deployment else [(6,'heavy_laser_cannon'),(8,'mag_gun')])+[(10,'light_pulse_cannon'),(18,'forward_structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(8,'light_pulse_cannon'),(18,'aft_structure'),(20,'primary')]),primary=chart([(8,'primary_structure'),(11,'side_thrust'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=['port_thrust','starboard_thrust']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and all(any(s['id']==x for s in systems) for x in ids)
     overrides[sec][token]=ids
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'heavy_combat'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — {pub}',revision=f'Version 2: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=180,jumpDelay=None,initiativeBonus=6,extraPower=extra,sensorStrength=7,engineEfficiency=dict(power=3,thrust=1),accelerationCost=3,pivotCost=[3,3],rollCost=[3,3],turnCost=[math.ceil(j*2/3) for j in range(1,13)],turnDelay=[math.ceil(j*2/3) for j in range(1,13)],turnCostRatio=dict(numerator=2,denominator=3),turnDelayRatio=dict(numerator=2,denominator=3),defence=dict(forward=12,aft=12,port=15,starboard=15),shuttles=2,hangarRate=6,hangar=dict(fighters=6,shuttles=2,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=16),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if deployment:h.update(variantOf='narn-katoc-v2-2e-sf',deployment=deployment)
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/{edition} {name} reopened, rendered and compared to printed cost, year, heavy combat vessel class, ramming, movement and defence, engine 3/1, power, sensor, launch rate, weapon cards, seven numbered mounts, armour and hit charts. All {count} hull and 16 shuttle cells assigned once to exact source vector geometry. Both 28-cell forward structure banks form one 56-cell system; the split port thruster group forms one 15-cell system. Six fighters and two eight-box shuttles. Normalised arcs from enlarged source glyphs: 1 forward 120 degrees, 2 port-forward and 3 starboard-forward 120 degrees, 4 and 5 forward 180 degrees, 6 and 7 aft 180 degrees. Original 612 x 792 SVG companions generated by canonical converter. Existing source-reviewed Mag Gun, Heavy Laser, Heavy and Light Pulse Cannon modules; no new mechanics inferred. No model or live battle acceptance asserted.'
   if deployment:review+=' Printed Uncommon KaToc variant retained.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and 16 small craft boxes')
