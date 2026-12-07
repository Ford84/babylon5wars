"""Source-reviewed Bin'Tak and Dag'Kar bundles. No runtime registration here.
Run the canonical import:ship CLI after regenerating source SVG companions.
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
 ('bintak',"Bin'Tak Dreadnought","bin'tak dreadnought",'5a809173fc65e2f625930dd0abbf4a7784dc6eb391d5e9bfcfd4e40ceb9edfe3',2245,1250,874,4),
 ('dagkar',"Dag'Kar Missile Frigate","dag'kar missile frigate",'b62210cdccdb1d944269826525f8147b6d2793e45b5548123ab40274c6450e7f',2240,750,244,2)]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,digest,year,points,count,shuttles) in enumerate(specs):
  member=f'Narn (official)/Ships of the Fleet/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-sf';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  dread=key=='bintak'
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0];groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert ('18 Fighters' if dread else '0 Fighters') in txt and f'{shuttles} Shuttles:' in txt
   assert ('Restricted Deployment (10%)' if dread else 'Limited Deployment (33%)') in txt
   assert len(groups)==(44 if dread else 26) and sum(map(len,groups.values()))==count+8*shuttles
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(groups[g])]
   l='light-pulse-cannon';a='twin-array';t='ion-torpedo';e='energy-mine';h='heavy-laser-cannon'
   if dread:
    defs=[W(10,1,'mag-gun','forward',5),W(1,2,h,'forward',5),W(2,3,h,'forward',5),W(22,4,h,'port',5),W(21,5,h,'starboard',5),W(37,6,h,'aft',5),W(36,7,h,'aft',5),
     W(8,8,e,'forward',5),W(9,9,e,'forward',5),W(17,10,t,'port',5),W(16,11,t,'starboard',5),
     W(25,12,a,'port',3),W(23,13,a,'port',3),W(24,14,a,'starboard',3),W(27,15,a,'starboard',3),
     W(5,16,l,'forward',3),W(42,17,a,'aft',3),W(13,18,l,'port',3),W(14,19,l,'starboard',3),W(38,20,l,'aft',3),W(39,21,l,'aft',3)]
    defs += [S(11,'retro_thrust_port','thruster','forward',5,5),S(12,'retro_thrust_starboard','thruster','forward',5,5),S(15,'forward_structure','structure','forward',6),
     S(18,'command','command','primary',7),S(19,'engine','engine','primary',6,12),S(20,'jump_aft_centre','jump-engine','primary',6,None,5),
     S(26,'hangar','hangar','primary',6,6),S(28,'port_structure','structure','port',5),S(29,'starboard_structure','structure','starboard',5),
     S(30,'sensors','sensor','primary',6,10,6),S(31,'reactor','reactor','primary',7),S(32,'port_thrust','thruster','port',5,6),S(33,'starboard_thrust','thruster','starboard',5,6),
     S(34,'primary_structure','structure','primary',6),S(35,'aft_structure','structure','aft',5),
     S(40,'main_thrust_port_1','thruster','aft',5,3),S(41,'main_thrust_starboard_1','thruster','aft',5,3),S(43,'main_thrust_port_2','thruster','aft',5,3),S(44,'main_thrust_starboard_2','thruster','aft',5,3)]
    arc_centres=[(308.3,263.7),(247.5,166.9),(369,166.9),(166.9,422.7),(449.1,422.8),(121.4,699.3),(483.2,720),(237.4,241.2),(379.2,241.2),(88.4,391.8),(485.1,369.6),(52.1,475.4),(106.6,452.9),(513.3,452.9),(571.8,479.9),(307.8,176.4),(309.4,742.8),(163.4,333.1),(447,332.4),(181.7,708.1),(438.2,708.1)]
    arcs=[(300,60),(300,60),(300,60),(240,0),(0,120),(180,300),(60,180),(300,60),(300,60),(240,0),(0,120),(240,0),(240,0),(0,120),(0,120),(300,60),(90,270),(240,60),(300,120),(90,270),(90,270)]
   else:
    defs=[W(g,n,e,'forward',4) for n,g in enumerate([5,6,9,10,13,14],1)]+[W(g,n,t,'forward',4) for n,g in enumerate([7,11,15,8,12,16],7)]
    defs += [S(1,'retro_thrust_port','thruster','forward',4,3),S(2,'retro_thrust_starboard','thruster','forward',4,3),
     S(17,'command','command','primary',5),S(18,'starboard_thrust','thruster','primary',4,4),S(19,'port_thrust','thruster','primary',4,4),S(20,'primary_structure','structure','primary',4),
     S(21,'engine','engine','primary',4,10),S(22,'reactor','reactor','primary',4),S(23,'sensors','sensor','primary',4,6,2),S(24,'hangar','hangar','primary',4,2),
     S(25,'main_thrust_starboard','thruster','aft',4,5),S(26,'main_thrust_port','thruster','aft',4,5)]
    arc_centres=[(310.4,335.7)]*6+[(195.8,360.4)]*3+[(450,360.4)]*3
    arcs=[(300,60)]*12
   glyphs=[]
   for drawing in page.get_drawings():
    f=drawing.get('fill');r=drawing['rect'];it=drawing['items']
    if not f or abs(f[0]-.411276)>.01 or not(4<r.width<24 and 4<r.height<24) or len(it)<3 or it[0][0]!='l' or it[-1][0]!='l' or it[0][1].distance_to(it[-1][-1])>.05:continue
    c=it[0][1];angle=lambda p:(math.degrees(math.atan2(p.x-c.x,-(p.y-c.y)))+360)%360
    x,y=angle(it[0][-1]),angle(it[-1][1]);mid=angle(it[1][-1])
    if (mid-x)%360>(y-x)%360+.1:x,y=y,x
    glyphs.append((c,(round(x/30)*30%360,round(y/30)*30%360)))
   assert len(glyphs)==(21 if dread else 3)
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
     start,end=arcs[n-1];c=fitz.Point(*arc_centres[n-1])
     match=min(glyphs,key=lambda g:g[0].distance_to(c))
     assert match[0].distance_to(c)<.5 and match[1]==(start,end),(name,n,match,(start,end))
     if dread:glyphs.remove(match)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/SF p.1 printed vector arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([3,4,6,7] if dread else [3,4])]
   assert used==set(groups) and all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==(40 if dread else 24) and len(mounts)==(21 if dread else 12)
   if dread:
    side=chart([(3,'side_thrust'),(5,'heavy_laser_cannon'),(6,'light_pulse_cannon'),(8,'twin_array'),(9,'ion_torpedo'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(3,'retro_thrust'),(5,'heavy_laser_cannon'),(6,'mag_gun'),(8,'energy_mine'),(9,'light_pulse_cannon'),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart([(6,'main_thrust'),(8,'heavy_laser_cannon'),(9,'twin_array'),(11,'light_pulse_cannon'),(18,'aft_structure'),(20,'primary')]),primary=chart([(8,'primary_structure'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   else:
    charts=dict(forward=chart([(4,'retro_thrust'),(8,'energy_mine'),(12,'ion_torpedo'),(17,'structure'),(20,'primary')]),aft=chart([(8,'main_thrust'),(14,'structure'),(20,'primary')]),primary=chart([(8,'side_thrust'),(11,'sensors'),(14,'engine'),(16,'hangar'),(19,'reactor'),(20,'command')]))
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=[sec+'_thrust'] if dread else ['port_thrust','starboard_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token=='structure':ids=['primary_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and all(any(s['id']==x for s in systems) for x in ids)
     overrides[sec][token]=ids
   turn=(1,1) if dread else (1,2);limit=10 if dread else 33
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'capital' if dread else 'medium'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — Ships of the Fleet',revision='Version 2: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=460 if dread else 60,jumpDelay=20 if dread else None,initiativeBonus=0 if dread else 12,extraPower=0,sensorStrength=10 if dread else 6,engineEfficiency=dict(power=3,thrust=1),accelerationCost=4 if dread else 3,pivotCost=[4,4] if dread else [2,2],rollCost=[2,2],turnCost=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnDelay=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnCostRatio=dict(zip(['numerator','denominator'],turn)),turnDelayRatio=dict(zip(['numerator','denominator'],turn)),defence=dict(forward=16 if dread else 14,aft=16 if dread else 14,port=18 if dread else 14,starboard=18 if dread else 14),shuttles=shuttles,hangarRate=6 if dread else 2,hangar=dict(fighters=18 if dread else 0,shuttles=shuttles,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=8*shuttles),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False,limitedDeploymentPercent=limit,specialNotes=['Restricted Deployment (10%)' if dread else 'Limited Deployment (33%)'])
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/SF {name} reopened and rendered; compared all printed class, service, points, manoeuvring, defence, engine, jump, power, sensor, hangar, individual numbered weapons, armour and hit charts. Assigned all {count} hull and {8*shuttles} shuttle cells exactly once to PDF vector fills; independently measured corresponding gray arc glyph endpoints, normalised to nearest 30 degrees. Regenerated both SVGs with canonical converter; existing fleet percentage limit {limit}% retained, original printed wording preserved. Existing Energy Mine, Ion Torpedo and other source-reviewed weapon modules; no model or live gameplay acceptance asserted.'
   if dread:review+=' 21 mounts: six Heavy Lasers, five Twin Arrays, five Light Pulse Cannons, two Ion Torpedoes, two Energy Mines and one Mag Gun. 18 fighters; hangar launch rating 6; sensors 10/6 power and jump engine 5 power.'
   else:review+=' 12 separate generated ballistic launchers: six Energy Mines, six Ion Torpedoes; three shared printed forward arc glyphs (one all-mines and two three-torpedo groups). The same 55-box primary structure receives both forward and aft structure hits. No magazine or missile rack (distinct DagKur design deferred).'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and {8*shuttles} shuttle boxes')
