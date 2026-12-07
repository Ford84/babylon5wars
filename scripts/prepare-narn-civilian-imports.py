"""Source-reviewed Narn civilian cargo ships and disabled LCV source bundles bundles. No runtime registration here.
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
def C(g,id,sec,arm,rate):
 return S(g,id,'cargo',sec,arm,rate)
def merge_boxes(groups,indices):
 return sorted([c for g in indices for c in groups[g]],key=lambda c:(round(c[1],2),c[0]))
specs=[
 ('arcismus','Arcismus Supply Ship','Ships of the Fleet/narn arcismus supply ship.pdf','SF',2,'65937c03bb51021a5b97516b47eebc8eb29f30e022f7dc17f229af1a7060909c',2242,375,436,4),
 ('tlacran',"T'Lacran Barge","Raiders-2/narn T'Lacran barge.pdf",'RP2',1,'ecd2632c1c60aaf725bd2e4865cdc1552e03d8b00259061245b0e9008645eca4',2217,130,276,1),
 ('tlos',"T'Los Bulk Freighter","Raiders-2/narn TLos bulk freighter.pdf",'RP2',1,'09c7dca2f36abac6c22ceee71110216f6e3efcbc6d768faabe16fff65dd8698b',2223,260,721,10),
 ('dsharda',"D'Sharda Freighter","Raiders-2/narn dsharda freighter.pdf",'RP2',1,'35dc5b6d345524ea229bfdc54438b87d3294993ffe2f3dbcbf6c97db48ee7a0f',2216,60,63,0),
 ('dsharda-pulse',"Pulse D'Sharda Freighter","Raiders-2/narn dsharda freighter.pdf",'RP2',1,'35dc5b6d345524ea229bfdc54438b87d3294993ffe2f3dbcbf6c97db48ee7a0f',2241,80,67,0)]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,member,edition,version,digest,year,points,count,craft) in enumerate(specs):
  member='Narn (official)/'+member;pdf=z.read(member);assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v{version}-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  arc=key=='arcismus';barge=key=='tlacran';bulk=key=='tlos';lcv=key.startswith('dsharda');pulse=key=='dsharda-pulse'
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   page=doc[0];assert len(doc)==1 and tuple(page.rect)==(0,0,612,792) and page.rotation==0
   groups=group_cells(page);txt=page.get_text();assert name in txt
   l='light-pulse-cannon';b='burst-beam'
   if arc:
    assert len(groups)==31 and sum(map(len,groups.values()))==468 and '4 Cargo Shuttles' in txt
    defs=[W(2,1,b,'forward',4),W(3,2,b,'forward',4),W(31,3,b,'aft',2),W(10,4,l,'port',2),W(11,5,l,'starboard',2),W(29,6,l,'aft',4),W(30,7,l,'aft',4),
     S(5,'forward_structure','structure','forward',4),S(8,'retro_thrust_port','thruster','forward',4,3),S(9,'retro_thrust_starboard','thruster','forward',4,3),
     S(12,'primary_structure','structure','primary',5),S(13,'engine','engine','primary',4,10),S(14,'sensors','sensor','primary',4,6,3),
     S(15,'starboard_structure','structure','starboard',4),S(16,'port_structure','structure','port',4),S(17,'port_thrust','thruster','port',4,3),S(18,'starboard_thrust','thruster','starboard',4,3),
     S(19,'command','command','primary',5),S(20,'reactor','reactor','primary',5),C(21,'cargo_c','primary',4,2),C(22,'cargo_b','starboard',4,3),C(23,'cargo_a','port',4,3),
     S(24,'hangar','hangar','primary',4,1),S(25,'jump_aft_centre','jump-engine','primary',4,None,3),S(26,'aft_structure','structure','aft',5),S(27,'main_thrust_port','thruster','aft',3,5),S(28,'main_thrust_starboard','thruster','aft',3,5)]
    angles=[(270,90),(270,90),(90,270),(240,0),(0,120),(90,270),(90,270)]
    tracks=[1,4,6,7];unused=[]
    side=chart([(5,'side_thrust'),(8,'light_pulse_cannon'),(12,'cargo'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(8,'retro_thrust'),(11,'burst_beam'),(18,'forward_structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(9,'light_pulse_cannon'),(11,'burst_beam'),(18,'aft_structure'),(20,'primary')]),port=side,starboard=side,primary=chart([(6,'primary_structure'),(8,'cargo'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   elif barge:
    assert len(groups)==17 and sum(map(len,groups.values()))==286 and '1 Cargo Shuttle' in txt
    defs=[W(4,1,l,'forward',2),W(5,2,l,'forward',2),S(3,'hangar','hangar','forward',3,1),S(6,'command','command','forward',3),
     S(7,'retro_thrust_port','thruster','forward',2,2),S(8,'retro_thrust_starboard','thruster','forward',2,2),S(9,'sensors','sensor','primary',3,2,2),
     S(10,'starboard_thrust','thruster','primary',2,2),S(11,'port_thrust','thruster','primary',2,2),S(12,'engine','engine','primary',3,4),S(13,'reactor','reactor','primary',3),S(14,'primary_structure','structure','primary',4),
     S(15,'main_thrust_port','thruster','aft',2,2),S(16,'main_thrust_starboard','thruster','aft',2,2),C(17,'cargo_a','aft',0,5)]
    angles=[(240,0),(0,120)];tracks=[2];unused=[1] # historical refit inset, not an installed modern mount
    charts=dict(forward=chart([(4,'retro_thrust'),(7,'light_pulse_cannon'),(9,'command'),(10,'hangar'),(17,'structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(12,'cargo'),(17,'structure'),(20,'primary')]),primary=chart([(7,'side_thrust'),(13,'cargo'),(15,'sensors'),(17,'engine'),(20,'reactor')]))
   elif bulk:
    assert len(groups)==41 and sum(map(len,groups.values()))==803 and '10 Cargo Shuttles' in txt
    defs=[W(1,1,l,'forward',2),W(2,2,l,'forward',2),W(36,3,l,'aft',2),W(35,4,l,'aft',2),S(4,'forward_structure','structure','forward',4),
     C(12,'cargo_a','port',2,8),C(13,'cargo_d','starboard',2,8),S(16,'retro_thrust_port','thruster','forward',4,3),S(17,'retro_thrust_starboard','thruster','forward',4,3),
     C(18,'cargo_b','port',2,8),C(19,'cargo_e','starboard',2,8),S(20,'reactor','reactor','primary',5),C(21,'cargo_c','port',2,8),C(22,'cargo_f','starboard',2,8),
     S(23,'quarters_port','quarters','primary',4),S(24,'quarters_starboard','quarters','primary',4),S(25,'hangar','hangar','primary',5,6),S(26,'sensors','sensor','primary',5,5,3),
     S(27,'primary_structure','structure','primary',5),S(28,'command','command','primary',5),S(29,'engine','engine','primary',5,8),
     S(30,'starboard_thrust','thruster','starboard',4,4),S(31,'port_thrust','thruster','port',4,4),S(32,'starboard_structure','structure','starboard',4),S(33,'port_structure','structure','port',4),S(34,'aft_structure','structure','aft',4),
     S(37,'main_thrust_starboard_1','thruster','aft',4,2),S(38,'main_thrust_starboard_2','thruster','aft',4,2),S(39,'main_thrust_port_1','thruster','aft',4,2),S(40,'main_thrust_port_2','thruster','aft',4,2)]
    angles=[(270,90),(270,90),(90,270),(90,270)];tracks=[3,5,6,7,8,9,10,11,14,15];unused=[41]
    side=chart([(4,'side_thrust'),(9,'cargo_bc_ef'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(5,'retro_thrust'),(7,'light_pulse_cannon'),(10,'cargo_a_d'),(18,'forward_structure'),(20,'primary')]),aft=chart([(10,'main_thrust'),(12,'light_pulse_cannon'),(18,'aft_structure'),(20,'primary')]),port=side,starboard=side,primary=chart([(9,'primary_structure'),(11,'quarters'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   else:
    assert len(groups)==32 and sum(map(len,groups.values()))==260
    # Each configuration is represented twice on the single official sheet.
    # Preserve one complete physical track set, not four ships' damage in one record.
    w=l if pulse else 'light-particle-beam'
    defs=[W(7 if pulse else 21,1,w,'primary',1),W(5 if pulse else 22,2,w,'primary',1),S((1,3) if pulse else (17,19),'primary_structure','structure','primary',2),C(9 if pulse else 25,'cargo_a','primary',1,3),S(11 if pulse else 27,'control','control','primary',2,2,1),S(13 if pulse else 29,'reactor','reactor','primary',2),S(15 if pulse else 31,'drive','drive','primary',2,4)]
    angles=[(300,0),(0,60)];tracks=[];unused=[]
    # Pending importer adapter shape only; real LCV uses this single chart
    # irrespective of attack direction. Do not activate until supported.
    single=chart([(6,'structure'),(12,'cargo'),(15,'light_weapon'),(17,'drive'),(19,'reactor'),(20,'control')])
    charts=dict(forward=single,aft=single,primary=single,port=single,starboard=single)
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    indices=g if isinstance(g,tuple) else (g,)
    for n in indices:assert n not in used;used.add(n)
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(merge_boxes(groups,indices))]
   glyphs=[]
   if not lcv:
    for drawing in page.get_drawings():
     fill=drawing.get('fill');r=drawing['rect'];it=drawing['items']
     if not fill or abs(fill[0]-.411276)>.01 or not(4<r.width<24 and 4<r.height<24) or len(it)<3 or it[0][0]!='l' or it[-1][0]!='l':continue
     c=it[0][1]
     if math.hypot(c.x-it[-1][-1].x,c.y-it[-1][-1].y)>.05:continue
     angle=lambda p:(math.degrees(math.atan2(p.x-c.x,-(p.y-c.y)))+360)%360
     x,y=angle(it[0][-1]),angle(it[-1][1]);mid=angle(it[1][-1])
     if (mid-x)%360>(y-x)%360+.1:x,y=y,x
     glyphs.append((c,(round(x/30)*30%360,round(y/30)*30%360)))
    assert len(glyphs)==len(angles)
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
     if not lcv:
      center=fitz.Point(sum((x['rect'][0]+x['rect'][2])/2 for x in track)/len(track),sum((x['rect'][1]+x['rect'][3])/2 for x in track)/len(track))
      match=min(glyphs,key=lambda g:g[0].distance_to(center));assert match[1]==(start,end),(name,n,match[1],(start,end));glyphs.remove(match)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version {version}: 2E/{edition} p.1 printed arc glyph, mount {n}')))
    systems.append(s)
   cargo_tracks=[dict(id=f'cargo_shuttle_{j+1}',boxes=8,damageBoxes=boxes(g,f'cargo_shuttle_{j+1}')) for j,g in enumerate(tracks)]
   assert all(len(t['damageBoxes'])==8 for t in cargo_tracks)
   assert sum(s['boxes'] for s in systems)==count,(name,sum(s['boxes'] for s in systems),count)
   if not lcv:assert used|set(unused)==set(groups) and not glyphs
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=[sec+'_thrust'] if sec in ('port','starboard') else ['port_thrust','starboard_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token=='structure':ids=['primary_structure']
     elif token=='retro_thrust':ids=['retro_thrust_port','retro_thrust_starboard']
     elif token=='main_thrust':ids=[x[1] for x in defs if x[2]=='thruster' and x[3]=='aft']
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif token=='cargo_a_d':ids=['cargo_a','cargo_d']
     elif token=='cargo_bc_ef':ids=['cargo_b','cargo_c'] if sec=='port' else ['cargo_e','cargo_f']
     elif token=='quarters':ids=['quarters_port','quarters_starboard']
     elif token=='cargo':ids=[s['id'] for s in systems if s['kind']=='cargo' and (s['section']==sec or barge or lcv)]
     elif token=='light_weapon':ids=['w_01','w_02']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and set(ids)<=set(x['id'] for x in systems),(name,sec,token,ids,[x['id'] for x in systems])
     overrides[sec][token]=ids
   turn=(1,3) if lcv else (1,1)
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'light_combat' if lcv else 'medium' if barge else 'capital'},dataRevision=1,source=dict(publication=f'{name} — '+('Ships of the Fleet' if arc else 'Raiders II'),revision=f'Version {version}: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=30 if lcv else 60 if barge else 180 if arc else 300,jumpDelay=32 if arc else None,initiativeBonus=4 if lcv else -4 if barge else 0 if arc else -3,extraPower=0,sensorStrength=2 if barge or lcv else 6 if arc else 5,engineEfficiency=dict(power=2 if lcv else 4 if arc else 3,thrust=1),accelerationCost=2 if lcv else 3 if barge else 5 if arc else 4,pivotCost=[1,1] if lcv else [3,3],rollCost=[1,1] if lcv else [2,2] if barge else [3,3],turnCost=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnDelay=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnCostRatio=dict(zip(['numerator','denominator'],turn)),turnDelayRatio=dict(zip(['numerator','denominator'],turn)),defence=dict(forward=10 if lcv else 12 if barge else 16,aft=10 if lcv else 12 if barge else 16,port=12 if lcv else 15 if barge else 16 if arc else 18,starboard=12 if lcv else 15 if barge else 16 if arc else 18),shuttles=0,hangarRate=0 if lcv else 6 if bulk else 1,hangar=dict(fighters=0,shuttles=0),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest),scsImage=f'/images/narn-{key}-v{version}-schematic.svg',selectable=False,automaticCombatReady=False)
   if craft:
    h['hangar'].update(cargoFlyers=craft,cargoFlyerProfile='narn-cargo-shuttle',cargoFlyerDamageBoxes=8)
    h['scs']['cargoFlyerTracks']=cargo_tracks;h['damageDiagram']['cargoFlyerBoxes']=craft*8
   if barge or bulk:
    h['servicePeriod']=dict(start=2244,end=None)
    h['specialNotes']=[f'Printed light particle beam historical configuration {year}–2243 costs {110 if barge else 240} CP; not this pulse refit. Source refit inset retained.']
   if lcv:
    h.update(agile=True,atmosphericCapable=True,specialNotes=['Common Availability','Atmospheric Capable','LCV single all-aspect hit chart; disabled pending actual combined control/drive and EW rules.'])
    h['sourceMechanics']=[dict(id=id,kind='mechanic',description=desc,sourceReference='Kitchen Sink 9.1.4 Light Combat Vessel; Raiders II DSharda SCS v1') for id,desc in [('lcv-control','Combined control: Sensor criticals; destroyed sensor but separate C&C critical once, no automatic command loss.'),('lcv-drive','Combined drive applies thrust in any direction; Engine criticals; no overthrust.'),('lcv-ew','All but two EW points must be used offensively.'),('lcv-damage','Single hit location chart all directions, only weapon called shots, reactor shutdown without hull destruction or overload.')]]
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   if not lcv:
    review=f'Original {name} Version {version}: 2E/{edition} rendered and compared to printed stats, weapons, armour, icon values, hit locations and all {count} physical hull boxes plus {craft*8} dedicated eight-box cargo shuttle boxes. All physical source vector cells assigned once; separate historical inset excluded if present. Original arcs measured from gray vectors and normalised to hex-sector angles. Cargo hold transfer ratings are printed numbers, not armour. Dedicated cargo craft reuse reviewed cargo-transfer/recovery logic with printed eight-box, thrust 4, armour 1 and 10/12 defence; shuttle initiative +9 from Compendium. No model or live battle acceptance asserted.'
    if barge:review+=' Unarmoured cargo A: no armour circle printed, zero protection per general armour rule. Both aft and primary cargo hits resolve to this same 150-box track.'
    if bulk:review+=' Cargo A/D forward chart spans both forward cargo bays; side BC/EF resolves to the respective side pair. Quarters are two separately armoured passive civilian compartment tracks; no inferred passenger transfer rate or headcount.'
    if barge or bulk:review+=' The printed early-service particle-beam inset is not a modern mount. Only the 2244+ pulse configuration is enabled by this bundle; historical reconstruction remains pending.'
    (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
   print(f'{name}: {count} hull boxes, {craft*8} cargo craft boxes; '+('development only' if lcv else 'reviewed pulse/cargo configuration'))
  # D'Sharda has Arial labels not present in the standard AoG font map.
  # Preserve exact outlined original; editable version uses the source family.
  font_args=[]
  if lcv:
   font_map=d/'font-map.json';font_map.write_text(json.dumps({'Arial':'Arial'}))
   font_args=['--font-map',str(font_map)]
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v{version}-schematic.svg'),'--report',str(d/'conversion-report.json')]+font_args,check=True)
