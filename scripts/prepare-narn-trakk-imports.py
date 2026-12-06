"""Source-reviewed T'Rakk family bundles. No runtime registration here.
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
 ('trakk',"T'Rakk Frigate","t'rakk frigate",'SF','Ships of the Fleet','a0fe0e86e3b455b4c7d3d162c7387970f6ffbc991e86bf90488664017bbd68ab',2213,350,224,None),
 ('tnorr',"T'Norr Frigate","t'norr frigate",'SF2','SOTF2 non-CD','43e25888ec6cc7e37a3231075f7e2766add97cc449ccc282afd43c0677e34689',2255,425,220,'Uncommon')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,edition,pub,digest,year,points,count,deployment) in enumerate(specs):
  member=f'Narn (official)/{pub}/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0];groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert '0 Fighters' in txt and '1 Shuttle:' in txt and 'Atmospheric Capable' in txt
   assert len(groups)==18 and sum(map(len,groups.values()))==count+8
   if deployment:assert "T'Rakk Variant (Uncommon)" in txt
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(groups[g])]
   heavy='heavy-pulse-cannon' if deployment else 'heavy-plasma-cannon';light='light-pulse-cannon' if deployment else 'standard-particle-beam'
   defs=[
    W(2,1,heavy,'forward',4),W(3,2,heavy,'forward',4),W(4,3,light,'forward',2),W(16,4,light,'aft',2),
    S(5,'retro_thrust_centre','thruster','forward',4,4),S(6,'forward_structure','structure','forward',4),
    S(7,'primary_structure','structure','primary',4),S(8,'port_thrust','thruster','primary',4,4),
    S(9,'hangar','hangar','primary',3,1),S(10,'starboard_thrust','thruster','primary',4,4),
    S(11,'command','command','primary',4),S(12,'reactor','reactor','primary',4),
    S(13,'engine','engine','primary',4,6),S(14,'sensors','sensor','primary',4,6,3),
    S(15,'aft_structure','structure','aft',4),S(17,'main_thrust_port','thruster','aft',4,3),S(18,'main_thrust_starboard','thruster','aft',4,3)]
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
     start,end=([(300,60),(300,60),(240,120),(60,300)] if deployment else [(300,0),(0,60),(240,120),(60,300)])[n-1]
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(1,'shuttle_1')]
   assert used==set(groups) and len(ordinary[0])==8
   assert sum(s['boxes'] for s in systems)==count and len(systems)==17 and len(mounts)==4
   charts=dict(forward=chart([(4,'retro_thrust'),(8,heavy.replace('-','_')),(10,light.replace('-','_')),(18,'forward_structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(8,light.replace('-','_')),(18,'aft_structure'),(20,'primary')]),primary=chart([(7,'primary_structure'),(12,'side_thrust'),(14,'sensors'),(16,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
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
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'heavy_combat'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — {pub}',revision=f'Version 2: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=120,jumpDelay=None,initiativeBonus=6,extraPower=0,atmosphericCapable=True,specialNotes=['Atmospheric Capable'],sensorStrength=6,engineEfficiency=dict(power=3,thrust=1),accelerationCost=2,pivotCost=[1,1],rollCost=[2,2],turnCost=[math.ceil(j/3) for j in range(1,13)],turnDelay=[math.ceil(j/2) for j in range(1,13)],turnCostRatio=dict(numerator=1,denominator=3),turnDelayRatio=dict(numerator=1,denominator=2),defence=dict(forward=10,aft=10,port=16,starboard=16),shuttles=1,hangarRate=1,hangar=dict(fighters=0,shuttles=1,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=8),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if deployment:h.update(variantOf='narn-trakk-v2-2e-sf',deployment=deployment)
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/{edition} {name} reopened, rendered and compared to printed cost, year, heavy combat class, ramming 120, turn cost 1/3 speed, delay 1/2 speed, acceleration 2, pivot 1+1, roll 2+2, defence 10/16, engine 3/1, initiative +6, extra power 0, sensor 6 and launch rate 1, weapons, armour and hit charts. All {count} hull and eight shuttle cells assigned once to exact PDF vector geometry. One ordinary eight-box shuttle, no fighters. Printed Atmospheric Capable flag preserved; current tactical maps have no planetary atmospheric combat, so this review covers space combat only. Normalised arcs based on enlarged source glyphs: T Rakk plasma 60-degree forward-side fans versus T Norr pulse 120-degree forward fans, broad 240-degree forward/aft light mounts. Original SVG companions generated by canonical converter. Existing Heavy Plasma, Standard Particle Beam and Pulse Cannon cards. No model or live battle acceptance asserted.'
   if deployment:review+=' Printed Uncommon T Rakk variant retained.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and 8 small craft boxes')
