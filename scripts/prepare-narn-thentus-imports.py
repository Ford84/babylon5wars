"""Source-reviewed Thentus family bundles. No runtime registration here.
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
 ('thentus',"Thentus Frigate","thentus frigate",'SF','Ships of the Fleet','7339d5e61388613b3ba01d1fdb5a33bbc1c388fc0f6c7b373f4fcf2f8600c6ba',2215,425,None),
 ('heavy-thentus',"Heavy Thentus Frigate","heavy thentus frigate",'SF2','SOTF2 non-CD','e793423699e916cf9631a1a092bccbecd42aeefde773ebcdeaa93363d6bb0548',2247,500,'Uncommon')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,edition,pub,digest,year,points,deployment) in enumerate(specs):
  member=f'Narn (official)/{pub}/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0]; groups=group_cells(page); txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt and 'Agile Ship' in txt
   assert '0 Fighters' in txt and '2 Shuttles:' in txt
   assert len(groups)==20 and sum(map(len,groups.values()))==238
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{i+1}',rect=list(c)) for i,c in enumerate(groups[g])]
   special='medium-pulse-cannon' if deployment else 'burst-beam'
   defs=[
    W(3,1,'medium-laser-cannon','forward',3),W(4,2,'medium-laser-cannon','forward',3),
    W(8,3,special,'primary',4),W(9,4,special,'primary',4),
    W(6,5,'twin-array','forward',3),W(7,6,'twin-array','forward',3),
    W(18,7,'twin-array','aft',3),W(19,8,'twin-array','aft',3),
    S(5,'retro_thrust_centre','thruster','forward',4,6),
    S(10,'reactor','reactor','primary',4),
    S(11,'port_thrust','thruster','primary',4,5),S(12,'starboard_thrust','thruster','primary',4,5),
    S(13,'command','command','primary',4),S(14,'hangar','hangar','primary',4,2),
    S(15,'primary_structure','structure','primary',4),S(16,'sensors','sensor','primary',4,7,3),
    S(17,'engine','engine','primary',4,12),S(20,'main_thrust_centre','thruster','aft',4,12)]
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
     start,end=[(270,90),(270,90),(180,0),(0,180),(210,30),(330,150),(120,300),(60,240)][n-1]
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([1,2])]
   assert used==set(groups) and all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==222 and len(systems)==18 and len(mounts)==8
   charts=dict(forward=chart([(5,'retro_thrust'),(8,'medium_laser_cannon'),(11,'twin_array'),(17,'primary_structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(9,'twin_array'),(17,'primary_structure'),(20,'primary')]),primary=chart([(7,'side_thrust'),(9,special.replace('-','_')),(12,'sensors'),(15,'engine'),(16,'hangar'),(19,'reactor'),(20,'command')]))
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
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'medium'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — {pub}',revision=f'Version 2: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=70,jumpDelay=None,initiativeBonus=13,extraPower=0,agile=True,sensorStrength=7,engineEfficiency=dict(power=3,thrust=1),accelerationCost=2,pivotCost=[2,2],rollCost=[1,1],turnCost=[math.ceil(j/2) for j in range(1,13)],turnDelay=[math.ceil(j/3) for j in range(1,13)],turnCostRatio=dict(numerator=1,denominator=2),turnDelayRatio=dict(numerator=1,denominator=3),defence=dict(forward=12,aft=12,port=14,starboard=14),shuttles=2,hangarRate=2,hangar=dict(fighters=0,shuttles=2,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=222,sourceSha256=digest,smallCraftBoxes=16),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if deployment:h.update(variantOf='narn-thentus-v2-2e-sf',deployment=deployment)
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/{edition} {name} reopened, rendered and compared to printed cost, year, medium class, Agile Ship, ramming, movement and defence, engine 3/1, power, sensor, launch rate, weapon cards, eight numbered mounts, armour and hit charts. All 222 hull and 16 shuttle cells assigned once to exact source vector geometry. Medium hull uses a single 60-cell primary structure; forward/aft structure chart hits resolve to that same physical track. Normalised arcs from enlarged source glyphs; original 612 x 792 SVG companions generated by canonical converter. Printed agility uses existing agile snap turn, immediate pivot and roll, turn into pivot and skin dance mechanics. No model or live battle acceptance asserted.'
   if deployment:review+=' Printed Uncommon Thentus variant retained; two medium pulse cannons replace burst beams.'
   else:review+=' Burst Beam printed Standard on SCS, Special in detailed Compendium electro-burst rules, pp87–88; uses the existing dedicated guided Special replay rather than physical damage.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified 222 ship boxes and 16 small craft boxes')
