"""Batch 15: source-locked SOTM hull preparation. Run canonical importer separately."""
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
 ("dagkur","Dag'Kur Early Missile Frigate","S9","f2754b555b023a729a360ccae76f21c6d47d67c6486ab4c5b35aa49185b6b8a8",2218,725,222),
 ("lkarus","L'karus Raider Cruiser","RPP2","82746fe939f3ec5342c107341e7f352a3e24580144fed88e9eee39c57e14fdd4",2215,600,496)]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,edition,digest,year,points,count) in enumerate(specs):
  member=f'Narn (official)/SOTM/{key}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v1-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  dag=key=='dagkur'
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   page=doc[0];assert len(doc)==1 and tuple(page.rect)==(0,0,612,792) and page.rotation==0
   groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert sum(map(len,groups.values()))==(398 if dag else 512)
   m='medium-plasma-cannon';b='light-particle-beam';h='heavy-plasma-cannon';rack='class-s-missile-rack'
   if dag:
    defs=[W(g,n,rack,'forward',4) for n,g in enumerate([17,18,37,38,19,20,39,40],1)]
    defs += [S(3,'retro_thrust_port','thruster','forward',4,3),S(4,'retro_thrust_starboard','thruster','forward',4,3),
     S(45,'command','command','primary',5),S(46,'starboard_thrust','thruster','primary',4,4),S(47,'port_thrust','thruster','primary',4,4),
     S(48,'primary_structure','structure','primary',4),S(49,'engine','engine','primary',4,10),S(50,'reactor','reactor','primary',4),
     S(51,'sensors','sensor','primary',4,6,2),S(52,'hangar','hangar','primary',4,2),
     S(53,'main_thrust_starboard','thruster','aft',4,5),S(54,'main_thrust_port','thruster','aft',4,5)]
    angles=[(300,60)]*8
    charts=dict(forward=chart([(4,'retro_thrust'),(12,'missile_rack'),(17,'structure'),(20,'primary')]),aft=chart([(8,'main_thrust'),(14,'structure'),(20,'primary')]),primary=chart([(8,'side_thrust'),(11,'sensors'),(14,'engine'),(16,'hangar'),(19,'reactor'),(20,'command')]))
    ammo_groups=[(5,6,9,10),(13,14,21,22),(25,26,29,30),(33,34,41,42),(7,8,11,12),(15,16,23,24),(27,28,31,32),(35,36,43,44)]
   else:
    defs=[W(5,1,h,'forward',4),W(30,2,h,'aft',4),W(10,3,m,'port',4),W(11,4,m,'port',4),W(12,5,m,'starboard',4),W(13,6,m,'starboard',4),
     W(3,7,b,'forward',2),W(4,8,b,'forward',2),W(26,9,b,'aft',2),W(27,10,b,'aft',2)]
    defs += [S(7,'retro_thrust_port','thruster','forward',4,4),S(6,'retro_thrust_starboard','thruster','forward',4,4),S(8,'forward_structure','structure','forward',4),
     S(9,'hangar','hangar','primary',5,6),S(14,'engine','engine','primary',5,12),S(15,'command','command','primary',5),
     S(16,'jump_aft_centre','jump-engine','primary',3,None,3),S(17,'starboard_structure','structure','starboard',3),S(18,'port_structure','structure','port',3),
     S(19,'cargo_a','cargo','primary',4,2),S(20,'port_thrust','thruster','port',4,4),S(21,'starboard_thrust','thruster','starboard',4,4),
     S(22,'sensors','sensor','primary',4,6,4),S(23,'reactor','reactor','primary',5),S(24,'primary_structure','structure','primary',5),
     S(25,'aft_structure','structure','aft',4),S(28,'main_thrust_port','thruster','aft',4,6),S(29,'main_thrust_starboard','thruster','aft',4,6)]
    angles=[(300,60),(120,240),(240,0),(240,0),(0,120),(0,120),(270,90),(270,90),(90,270),(90,270)]
    side=chart([(6,'side_thrust'),(9,'medium_plasma_cannon'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(6,'retro_thrust'),(8,'heavy_plasma_cannon'),(10,'light_particle_beam'),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart([(6,'main_thrust'),(8,'heavy_plasma_cannon'),(10,'light_particle_beam'),(18,'aft_structure'),(20,'primary')]),primary=chart([(6,'primary_structure'),(8,'cargo'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
    ammo_groups=[]
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    indices=g if isinstance(g,tuple) else (g,)
    for n in indices:
     assert n not in used;used.add(n)
    rects=sorted([c for n in indices for c in groups[n]],key=lambda c:(round(c[1],2),c[0]))
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(rects)]
   glyphs=[]
   for drawing in page.get_drawings():
    fill=drawing.get('fill');r=drawing['rect'];it=drawing['items']
    if not fill or abs(fill[0]-.411276)>.01 or not(4<r.width<24 and 4<r.height<24) or len(it)<2 or it[0][0]!='l' or it[1][0]!='c':continue
    c=it[0][1];angle=lambda v:(math.degrees(math.atan2(v.x-c.x,-(v.y-c.y)))+360)%360
    x=angle(it[0][-1]);y=angle(it[-1][1] if it[-1][0]=='l' else it[-1][-1]);mid=angle(it[1][-1])
    x,y,mid=(round(v/30)*30%360 for v in (x,y,mid))
    if (mid-x)%360>(y-x)%360:x,y=y,x
    if len(it)==2 and (y-x)%360>180:x,y=y,x
    glyphs.append((c,(x,y)))
   assert len(glyphs)==(1 if dag else 10)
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
    if kind=='cargo':s['transferRate']=icon
    if kind=='thruster' and sec=='primary':s['thrustSection']='port' if id=='port_thrust' else 'starboard'
    if w:
     s.update(weaponCardId=w,mountNumber=n);start,end=angles[n-1]
     center=fitz.Point(sum((x['rect'][0]+x['rect'][2])/2 for x in track)/len(track),sum((x['rect'][1]+x['rect'][3])/2 for x in track)/len(track))
     match=min(glyphs,key=lambda g:g[0].distance_to(center))
     assert match[1]==(start,end),(name,n,match[1],(start,end))
     if not dag:glyphs.remove(match)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} original 2E/{edition} p.1 printed arc')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([1,2])]
   ammunition=[dict(mountId=f'w_{j+1:02d}',capacity=20,rectangles=boxes(g,f'ammunition_{j+1}')) for j,g in enumerate(ammo_groups)]
   assert all(len(t)==8 for t in ordinary) and all(len(a['rectangles'])==20 for a in ammunition)
   assert used==set(groups) and (dag or not glyphs)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==(20 if dag else 28)
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='structure':ids=['primary_structure']
     elif token=='side_thrust':ids=['port_thrust','starboard_thrust'] if dag else [sec+'_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif token=='cargo':ids=['cargo_a']
     elif token=='missile_rack':ids=[m['id'] for m in mounts]
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and set(ids)<=set(x['id'] for x in systems)
     overrides[sec][token]=ids
   turn=(1,2) if dag else (1,1)
   record=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'medium' if dag else 'capital'},dataRevision=1,source=dict(publication=name+' — Ship of the Month',revision=f'Version 1: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=60 if dag else 270,jumpDelay=None if dag else 20,initiativeBonus=12 if dag else 1,extraPower=0,sensorStrength=6,engineEfficiency=dict(power=3,thrust=1),accelerationCost=3,pivotCost=[2,2] if dag else [4,2],rollCost=[2,2] if dag else [2,1],turnCost=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnDelay=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnCostRatio=dict(zip(['numerator','denominator'],turn)),turnDelayRatio=dict(zip(['numerator','denominator'],turn)),defence=dict(forward=14 if dag else 15,aft=14 if dag else 15,port=14 if dag else 16,starboard=14 if dag else 16),shuttles=2,hangarRate=2 if dag else 6,hangar=dict(fighters=0 if dag else 6,shuttles=2,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=16),scsImage=f'/images/narn-{key}-v1-schematic.svg',selectable=False,automaticCombatReady=False)
   if dag:
    record['limitedDeploymentPercent']=33
    record['specialNotes']=['Dag\'Kar Variant (Common); Limited Deployment (33%). Eight separate 20-round Class-S missile magazines.']
    record['sourceMechanics']=[dict(id='class-s-missile-magazines',kind='mechanic',description='Eight independent 20-round magazines, 1 launch per 2 turns, rack +3/+3/+3 FC, basic missile standard damage 20, range 15, no interception as a weapon. Preserve per-rack ammunition tracks; implement ship missile type selection and lifecycle before activation.',sourceReference='DagKur 2E/S9 p.1; Kitchen Sink 8.11.3.1 and 8.11.4')]
    (d/'ammunition-source.json').write_text(json.dumps(dict(sourceSha256=digest,tracks=ammunition),indent=2)+'\n')
   (d/'ship.json').write_text(json.dumps(record,indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v1-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  # Receipt is deliberately not generated automatically. Inspect converted SVGs and
  # independently compare the JSON against the PDF before creating source-review.json.
  print(f'{name}: {count} hull cells, 16 shuttle cells, {len(ammunition)*20} ammunition cells; review converter output before import')
