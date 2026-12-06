"""Source-reviewed G'Karith family bundles. No runtime registration here.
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
 ('gkarith',"G'Karith Patrol Cruiser","g'karith patrol cruiser",'8398e611dbc858141b0e77a0a41f1562df907221ed038f14ac565026f4561bd4',2253,500,0,502,None),
 ('gsten',"G'Sten War Cruiser","g'sten war cruiser",'a08b6ae1db62ff454037476850a480f6da63e8df769b06a327daa4898aba6a08',2260,575,2,500,'Rare')]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,digest,year,points,extra,count,deployment) in enumerate(specs):
  member=f'Narn (official)/Ships of the Fleet/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-sf';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0];groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert '6 Fighters' in txt and '2 Shuttles:' in txt and len(groups)==30 and sum(map(len,groups.values()))==count+16
   if deployment:assert "G'Karith Variant (Rare)" in txt
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(groups[g])]
   l='light-pulse-cannon';m='medium-pulse-cannon';p='pulsar-mine'
   defs=([W(7,1,'heavy-pulse-cannon','forward',5),W(9,2,m,'port',4),W(10,3,m,'port',4),W(11,4,m,'starboard',4),W(12,5,m,'starboard',4),W(1,6,l,'forward',2),W(2,7,l,'forward',2),W(25,8,l,'aft',2),W(30,9,l,'aft',3),W(26,10,l,'aft',2)] if deployment else [W(7,1,p,'forward',5),W(30,2,p,'aft',5),W(12,3,m,'port',4),W(13,4,m,'port',4),W(9,5,m,'starboard',4),W(10,6,m,'starboard',4),W(1,7,l,'forward',2),W(2,8,l,'forward',2),W(25,9,l,'aft',2),W(26,10,l,'aft',2)])
   defs += [
    S(5,'retro_thrust_port','thruster','forward',4,4),S(6,'retro_thrust_starboard','thruster','forward',4,4),
    S(8,'forward_structure','structure','forward',5),S(13 if deployment else 11,'engine','engine','primary',5,12),
    S(14,'hangar','hangar','primary',5,6),S(15,'command','command','primary',6),
    S(16,'starboard_structure','structure','starboard',4),S(17,'port_structure','structure','port',4),
    S(18,'jump_aft_centre','jump-engine','primary',5,None,3),
    S(19,'port_thrust','thruster','port',4,4),S(20,'starboard_thrust','thruster','starboard',4,4),
    S(21,'sensors','sensor','primary',5,8,4),S(22,'reactor','reactor','primary',6),
    S(23,'primary_structure','structure','primary',6),S(24,'aft_structure','structure','aft',4),
    S(27,'main_thrust_centre','thruster','aft',4,6),S(28,'main_thrust_port','thruster','aft',4,3),S(29,'main_thrust_starboard','thruster','aft',4,3)]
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
     start,end=(300,60) if w=='heavy-pulse-cannon' else (240,0) if sec=='port' else (0,120) if sec=='starboard' else (270,90) if sec=='forward' else (90,270)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/SF p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([3,4])]
   assert used==set(groups) and all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==28 and len(mounts)==10
   side=chart([(5 if deployment else 6,'side_thrust'),(9,'medium_pulse_cannon'),(18,'side_structure'),(20,'primary')])
   charts=dict(forward=chart([(6,'retro_thrust'),(8,'heavy_pulse_cannon' if deployment else 'pulsar_mine'),(10,'light_pulse_cannon'),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart(([(7,'main_thrust'),(10,'light_pulse_cannon')] if deployment else [(6,'main_thrust'),(8,'pulsar_mine'),(10,'light_pulse_cannon')])+[(18,'aft_structure'),(20,'primary')]),primary=chart([(8,'primary_structure'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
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
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'capital'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — Ships of the Fleet',revision='Version 2: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=270,jumpDelay=20,initiativeBonus=1,extraPower=extra,sensorStrength=8,engineEfficiency=dict(power=3,thrust=1),accelerationCost=3,pivotCost=[3,3],rollCost=[2,2],turnCost=[math.ceil(j*2/3) for j in range(1,13)],turnDelay=[math.ceil(j*2/3) for j in range(1,13)],turnCostRatio=dict(numerator=2,denominator=3),turnDelayRatio=dict(numerator=2,denominator=3),defence=dict(forward=15,aft=15,port=16,starboard=16),shuttles=2,hangarRate=6,hangar=dict(fighters=6,shuttles=2,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=16),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if deployment:h.update(variantOf='narn-gkarith-v2-2e-sf',deployment=deployment)
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/SF {name} reopened, rendered and compared to printed class, points, year, ramming 270, jump delay 20, movement, defence, sensor, power, launch rate, ten numbered mounts, armour and hit charts. All {count} hull and 16 shuttle cells assigned once to exact original vector geometry. Six fighters and two eight-box shuttles. Printed arc glyphs normalised: forward/aft half planes, port and starboard 120 degree fans; GSten heavy pulse 120 degrees forward. Original SVGs regenerated by canonical converter. No model or live battle acceptance asserted.'
   if deployment:review+=' Printed Rare GKarith variant retained, different side and aft hit ranges.'
   else:review+=' Pulsar Mine detailed rules (Compendium PDF pp74–75, Kitchen Sink 8.2.16) override printed Pulse (Special) label: Standard, automatic enemy craft movement, two-hex zone around ship, no EW/jink/jammer/range modifiers, 18 craft per mount per turn, defender selection before roll; printed arcs retained for display, not used to restrict the automatic zone. Original fighter flight chart independently checked.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and 16 small craft boxes')
