"""Source-reviewed Sho'Kar and Sho'Kos family bundles. No runtime registration here.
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
 ('shokar',"Sho'Kar Light Scout Cruiser","sho'kar light scout cruiser",'eb3d3e085e0861255b29681fe7a5bc804d15052167b68c8f66bade54445e5439',2240,575,422),
 ('shokos',"Sho'Kos Patrol Cutter","sho'kos police cutter",'2e37075c4118d4e4acdeae45f3c45c7448b2f40e225062dbc3fe6e0742c09b4b',2240,325,175),
 ('shokov',"Sho'Kov Torpedo Cutter","sho'kov torpedo cutter",'577b0224cd07a5a37e1749ca32bfbd32c3d3363030f57e0985b1069a464c4064',2243,400,172)]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,digest,year,points,count) in enumerate(specs):
  member=f'Narn (official)/Ships of the Fleet/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-sf';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  scout=key=='shokar';torpedo=key=='shokov';shuttles=2 if scout else 1
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   page=doc[0];groups=group_cells(page);txt=page.get_text()
   assert name in txt and f'Point Value: {points}' in txt and f'In Service: {year}' in txt
   assert ('6 Fighters' if scout else '0 Fighters') in txt and ('2 Shuttles:' if scout else '1 Shuttle:') in txt
   assert len(groups)==(28 if scout else 18) and sum(map(len,groups.values()))==count+8*shuttles
   if scout:assert 'ELINT Ship' in txt and 'Limited Deployment (33%)' in txt
   else:assert 'Agile Ship' in txt and 'Atmospheric Capable' in txt
   if torpedo:assert "Sho'Kos Variant (Rare)" in txt
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    assert g not in used;used.add(g)
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(groups[g])]
   l='light-pulse-cannon';a='twin-array';b='burst-beam';t='ion-torpedo';m='medium-pulse-cannon'
   if scout:
    defs=[W(12,1,b,'port',4),W(11,2,b,'starboard',4),W(3,3,a,'forward',3),W(25,4,a,'aft',3),W(26,5,a,'aft',3),W(4,6,l,'forward',2),W(5,7,l,'forward',2),W(23,8,l,'aft',2),W(24,9,l,'aft',2),
    S(6,'forward_structure','structure','forward',4),S(7,'retro_thrust_port','thruster','forward',4,3),S(8,'retro_thrust_starboard','thruster','forward',4,3),
    S(9,'engine','engine','primary',5,10),S(10,'hangar','hangar','primary',5,6),S(13,'command','command','primary',5),
    S(14,'starboard_structure','structure','starboard',4),S(15,'port_structure','structure','port',4),
    S(16,'sensors','sensor','primary',5,10,6),S(17,'jump_aft_centre','jump-engine','primary',5,None,3),
    S(18,'port_thrust','thruster','port',4,3),S(19,'starboard_thrust','thruster','starboard',4,3),
    S(20,'reactor','reactor','primary',5),S(21,'primary_structure','structure','primary',5),S(22,'aft_structure','structure','aft',3),
    S(27,'main_thrust_port','thruster','aft',3,6),S(28,'main_thrust_starboard','thruster','aft',3,6)]
    arcs=[(240,0),(0,120),(270,90),(120,300),(60,240),(270,90),(270,90),(90,270),(90,270)]
   else:
    defs=[W(2,1,t if torpedo else m,'forward',3),W(3,2,t if torpedo else b,'forward',3),W(4,3,t if torpedo else b,'forward',3),W(15,4,l,'aft',2),W(16,5,l,'aft',2),
    S(5,'retro_thrust_port','thruster','forward',3,3),S(6,'retro_thrust_starboard','thruster','forward',3,3),
    S(7,'primary_structure','structure','primary',3),S(8,'command','command','primary',3),S(9,'reactor','reactor','primary',3),
    S(10,'port_thrust','thruster','primary',3,5),S(11,'starboard_thrust','thruster','primary',3,5),
    S(12,'hangar','hangar','primary',3,1),S(13,'engine','engine','primary',3,12),S(14,'sensors','sensor','primary',3,6,3),
    S(17,'main_thrust_port','thruster','aft',3,6),S(18,'main_thrust_starboard','thruster','aft',3,6)]
    arcs=[(240,120),(240,60),(300,120),(180,60),(300,180)]
   # Verify all arc glyph endpoints against the actual gray PDF vector fans.
   glyphs=[]
   for drawing in page.get_drawings():
    f=drawing.get('fill');r=drawing['rect'];it=drawing['items']
    if not f or abs(f[0]-.411276)>.01 or not(4<r.width<24 and 4<r.height<24) or len(it)<3 or it[0][0]!='l' or it[-1][0]!='l' or it[0][1].distance_to(it[-1][-1])>.05:continue
    c=it[0][1];angle=lambda p:(math.degrees(math.atan2(p.x-c.x,-(p.y-c.y)))+360)%360
    x,y=angle(it[0][-1]),angle(it[-1][1]);mid=angle(it[1][-1])
    if (mid-x)%360>(y-x)%360+.1:x,y=y,x
    glyphs.append((c,(round(x/30)*30%360,round(y/30)*30%360)))
   assert len(glyphs)==len(arcs)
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
     center=fitz.Point(sum((x['rect'][0]+x['rect'][2])/2 for x in track)/len(track),sum((x['rect'][1]+x['rect'][3])/2 for x in track)/len(track))
     match=min(glyphs,key=lambda g:g[0].distance_to(center))
     assert match[1]==(start,end),(name,n,match[1],(start,end))
     assert match[0].distance_to(center)<85
     glyphs.remove(match)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} Version 2: 2E/SF p.1 printed vector arc glyph, mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate([1,2] if scout else [1])]
   assert not glyphs and used==set(groups) and all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==count and len(systems)==(26 if scout else 17) and len(mounts)==(9 if scout else 5)
   if scout:
    side=chart([(6,'side_thrust'),(9,'burst_beam'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(6,'retro_thrust'),(8,'twin_array'),(11,'light_pulse_cannon'),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart([(6,'main_thrust'),(8,'light_pulse_cannon'),(11,'twin_array'),(18,'aft_structure'),(20,'primary')]),primary=chart([(8,'primary_structure'),(11,'jump_engine'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   else:
    charts=dict(forward=chart([(6,'retro_thrust')]+([(12,'ion_torpedo')] if torpedo else [(8,'medium_pulse_cannon'),(12,'burst_beam')])+[(17,'structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(10,'light_pulse_cannon' if torpedo else 'twin_array'),(17,'structure'),(20,'primary')]),primary=chart([(7,'side_thrust'),(11,'sensors'),(14,'engine'),(16,'hangar'),(19,'reactor'),(20,'command')]))
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='side_thrust':ids=[sec+'_thrust'] if scout else ['port_thrust','starboard_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token=='structure':ids=['primary_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif key=='shokos' and sec=='aft' and token=='twin_array':ids=['w_04','w_05']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and all(any(s['id']==x for s in systems) for x in ids)
     overrides[sec][token]=ids
   tc=(2,3) if scout else (1,2);td=(2,3) if scout else (1,3)
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'capital' if scout else 'medium'},dataRevision=1,source=dict(publication=f'Narn {name} SCS — Ships of the Fleet',revision='Version 2: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=200 if scout else 50,jumpDelay=20 if scout else None,initiativeBonus=2 if scout else 12,extraPower=3 if scout else 0 if torpedo else 2,sensorStrength=10 if scout else 6,engineEfficiency=dict(power=2 if scout else 3,thrust=1),accelerationCost=3 if scout else 2,pivotCost=[3,3] if scout else [2,2],rollCost=[2,2] if scout else [1,1],turnCost=[math.ceil(j*tc[0]/tc[1]) for j in range(1,13)],turnDelay=[math.ceil(j*td[0]/td[1]) for j in range(1,13)],turnCostRatio=dict(zip(['numerator','denominator'],tc)),turnDelayRatio=dict(zip(['numerator','denominator'],td)),defence=dict(forward=14 if scout else 10,aft=14 if scout else 10,port=15 if scout else 12,starboard=15 if scout else 12),shuttles=shuttles,hangarRate=6 if scout else 1,hangar=dict(fighters=6 if scout else 0,shuttles=shuttles,shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest,smallCraftBoxes=8*shuttles),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False)
   if scout:h.update(elint=True,limitedDeploymentPercent=33,specialNotes=['Limited Deployment (33%)','ELINT Ship'])
   else:h.update(agile=True,atmosphericCapable=True,specialNotes=['Agile Ship','Atmospheric Capable'])
   if key=='shokos':h['specialNotes'].append('Printed aft 7–10 Twin Array entry is inconsistent with weapon icons and card; resolve to installed Light Pulse Cannon mounts 4 and 5.')
   if torpedo:h.update(variantOf='narn-shokos-v2-2e-sf',deployment='Rare')
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   review=f'Original Version 2: 2E/SF {name} reopened and rendered. Printed points, service, class, manoeuvring, engine, defence, ramming, jump, initiative, power, complement, armour, system icon ratings, numbered mounts and hit-location ranges compared. Assigned all {count} hull and {8*shuttles} shuttle cells once to exact PDF vector geometry. Every arc endpoint independently measured from the corresponding vector glyph and rounded to the nearest 30 degrees; visually checked mount ownership. Canonical converter retains source artwork. Existing weapon mechanics; no model or live gameplay acceptance asserted.'
   if scout:review+=' ELINT and 33% limited deployment reuse current EW and fleet availability; sensor 10 costs 6 power.'
   else:review+=' Medium ship: single 48-cell primary structure for both aspects. Agile pivot/roll printed single 2/1 costs encoded in existing two-entry format; immediate manoeuvre charges first value only. Atmospheric capability retained as metadata; no atmospheric combat map.'
   if key=='shokos':review+=' Printed aft Twin Array discrepancy retained in hit chart, with explicit override to installed light pulse mounts 4 and 5; original SVG unmodified.'
   if torpedo:review+=' Rare ShoKos variant; three Ion Torpedo launchers.'
   (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  print(f'{name}: verified {count} ship boxes and {8*shuttles} shuttle boxes')
