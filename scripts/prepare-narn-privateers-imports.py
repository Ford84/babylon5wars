"""Source-reviewed Narn batch 12 privateer and gunboat source bundles. No runtime registration here.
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
# Select exactly one original physical diagram per configuration.
# Shared LCV engine and mixed cargo bay support are deliberately not modified.
files={
 'karus':("Raiders-2/Narn Privateer L'karus Raider Cruiser.pdf",'4d70666872ca715320013d9aa59e2e213ffc1e20f1e53333456cd84ec9e6a1d3',1,'RP2'),
 'laca':("Raiders-2/Narn Privateer T'Laca Light Carrier.pdf",'6f295baab3cd84e6fb7d248f4fa1e6a615c021c429de2400c3de204457faec73',1,'RP2'),
 'shon':("Raiders-2/Narn Privateer L'Shon class gunboats.pdf",'ea7bc6117f4e5644472475152ab9a21e96fa54867890cfefc06005d59e66ef88',1,'RP2'),
 'tarn':("Variants-4/narn d'tarn light gunboats.pdf",'7bd53ddaa2948b2ae02de0b2ce41749444f0d402201b27bee22c46a5568e9cc1',4,'V4')}
specs=[
 ('privateer-lkarus','karus',"Privateer L'karus Raider Cruiser",2231,450,475),
 ('privateer-tlaca','laca',"Privateer T'Laca Light Carrier",2226,300,151),
 ('privateer-lshon','shon',"Privateer L'Shon Gunboat",2223,120,58),
 ('privateer-lshon-pulse','shon',"Privateer L'Shon Pulse Gunboat",2244,150,63),
 ('dtarn-plasma','tarn',"D'Tarn Plasma Gunboat",2213,175,80),
 ('dtarn-escort','tarn',"D'Tarn Escort Gunboat",2236,200,85),
 ('dtarn-pulse','tarn',"D'Tarn Pulse Gunboat",2241,225,81),
 ('dtarn-attack','tarn',"D'Tarn Attack Gunboat",2246,225,85)]
with zipfile.ZipFile(archive) as z:
 for i,(key,family,name,year,points,count) in enumerate(specs):
  member,digest,version,edition=files[family];member='Narn (official)/'+member;pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v{version}-2e-{edition.lower()}';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  karus=family=='karus';laca=family=='laca';shon=family=='shon';lcv=family in ('shon','tarn')
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   page=doc[0];assert len(doc)==1 and tuple(page.rect)==(0,0,612,792) and page.rotation==0
   groups=group_cells(page);txt=page.get_text()
   assert sum(map(len,groups.values()))=={'karus':493,'laca':161,'shon':242,'tarn':331}[family]
   m='medium-plasma-cannon';l='light-pulse-cannon';p='medium-pulse-cannon';b='light-particle-beam'
   if karus:
    defs=[W(3,1,m,'forward',4),W(4,2,m,'forward',4),W(14,3,m,'port',4),W(15,4,m,'starboard',4),W(6,5,l,'forward',2),W(5,6,l,'forward',2),W(28,7,l,'aft',2),W(27,8,l,'aft',2),
     S(7,'retro_thrust_port','thruster','forward',4,4),S(8,'retro_thrust_starboard','thruster','forward',4,4),S(9,'forward_structure','structure','forward',4),S(10,'primary_structure','structure','primary',4),
     S(11,'cargo_a','cargo','primary',4,2),S(12,'port_structure','structure','port',4),S(13,'starboard_structure','structure','starboard',4),
     S(16,'reactor','reactor','primary',4),S(17,'sensors','sensor','primary',4,5,3),S(18,'hangar','hangar','primary',5,6),
     S(19,'port_thrust','thruster','port',4,5),S(20,'starboard_thrust','thruster','starboard',4,5),S(21,'command','command','primary',5),S(22,'engine','engine','primary',5,12),
     S(23,'aft_structure','structure','aft',3),S(24,'jump_aft_centre','jump-engine','aft',3,None,3),S(25,'main_thrust_starboard','thruster','aft',4,6),S(26,'main_thrust_port','thruster','aft',4,6)]
    angles=[(240,0),(0,120),(240,0),(0,120),(270,90),(270,90),(90,270),(90,270)]
    tracks=[1,2];unused=[29]
    side=chart([(6,'side_thrust'),(9,'medium_plasma_cannon'),(18,'side_structure'),(20,'primary')])
    charts=dict(forward=chart([(6,'retro_thrust'),(8,'medium_plasma_cannon'),(10,'light_pulse_cannon'),(18,'forward_structure'),(20,'primary')]),port=side,starboard=side,aft=chart([(6,'main_thrust'),(9,'jump_engine'),(11,'light_pulse_cannon'),(18,'aft_structure'),(20,'primary')]),primary=chart([(9,'primary_structure'),(11,'cargo'),(13,'sensors'),(15,'engine'),(17,'hangar'),(19,'reactor'),(20,'command')]))
   elif laca:
    defs=[W(3,1,m,'forward',4),W(4,2,m,'forward',4),W(7,3,l,'forward',2),W(8,4,l,'forward',2),
     S(5,'hangar','hangar','forward',3,1),S(6,'command','command','forward',3),
     S(9,'retro_thrust_port','thruster','forward',2,2),S(10,'retro_thrust_starboard','thruster','forward',2,2),
     S(11,'sensors','sensor','primary',3,4,2),S(12,'starboard_thrust','thruster','primary',2,2),S(13,'port_thrust','thruster','primary',2,2),
     S(14,'engine','engine','primary',3,4),S(15,'reactor','reactor','primary',3),S(16,'primary_structure','structure','primary',4),
     S(17,'main_thrust_port','thruster','aft',2,2),S(18,'main_thrust_starboard','thruster','aft',2,2),S(19,'hangar_pod','hangar','aft',1,6)]
    angles=[(240,0),(0,120),(240,0),(0,120)];tracks=[2];unused=[1]
    charts=dict(forward=chart([(4,'retro_thrust'),(6,'medium_plasma_cannon'),(8,'light_pulse_cannon'),(9,'command'),(10,'hangar'),(17,'structure'),(20,'primary')]),aft=chart([(6,'main_thrust'),(10,'hangar'),(17,'structure'),(20,'primary')]),primary=chart([(11,'side_thrust'),(14,'sensors'),(17,'engine'),(20,'reactor')]))
   elif shon:
    pulse=key.endswith('-pulse')
    defs=[W(9 if pulse else 29,1,p if pulse else m,'primary',2),W(7 if pulse else 25,2,l if pulse else b,'primary',1),W(5 if pulse else 27,3,l if pulse else b,'primary',1),
     S((1,3) if pulse else (21,23),'primary_structure','structure','primary',2),S(11 if pulse else 31,'control','control','primary',2,3,2),S((13,14,17) if pulse else (33,34,37),'reactor','reactor','primary',2),S(19 if pulse else 39,'drive','drive','primary',2,4)]
    angles=[(300,60),(300,0),(0,60)];tracks=[];unused=[]
    single=chart([(11,'structure'),(13,'forward_weapon'),(16,'side_weapon'),(18,'drive'),(19,'reactor'),(20,'control')])
    charts={k:single for k in ('forward','aft','port','starboard','primary')}
   else:
    configs={
     'dtarn-plasma':([2,9,10,3,5,11,13],[m,'light-plasma-cannon','light-plasma-cannon'],[(300,60),(240,60),(300,120)]),
     'dtarn-escort':([16,22,21,18,20,26,28],['twin-array','burst-beam','burst-beam'],[(240,120),(240,60),(300,120)]),
     'dtarn-pulse':([15,23,24,17,19,25,27],[p,l,l],[(300,60),(240,60),(300,120)]),
     'dtarn-attack':([1,8,7,4,6,12,14],['medium-laser-cannon','twin-array','twin-array'],[(300,60),(240,60),(300,120)])}
    g,ws,angles=configs[key]
    defs=[W(g[0],1,ws[0],'primary',3),W(g[1],2,ws[1],'primary',2),W(g[2],3,ws[2],'primary',2),S(g[3],'primary_structure','structure','primary',3),S(g[4],'reactor','reactor','primary',3),S(g[5],'control','control','primary',3,5,3),S(g[6],'drive','drive','primary',3,8)]
    tracks=[];unused=[]
    single=chart([(10,'structure'),(12,'forward_weapon'),(15,'side_weapon'),(17,'drive'),(19,'reactor'),(20,'control')])
    charts={k:single for k in ('forward','aft','port','starboard','primary')}
   used=set();systems=[];mounts=[]
   def boxes(g,id):
    indices=g if isinstance(g,tuple) else (g,)
    for n in indices:assert n not in used;used.add(n)
    rects=sorted([c for n in indices for c in groups[n]],key=lambda c:(round(c[1],2),c[0]))
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(rects)]
   # The original arc glyphs are gray sector paths, including implicitly
   # closed one-sector arcs (line + cubic). Match by actual diagram position.
   glyphs=[]
   for drawing in page.get_drawings():
    fill=drawing.get('fill');r=drawing['rect'];it=drawing['items']
    if not fill or abs(fill[0]-.411276)>.01 or not(4<r.width<24 and 4<r.height<24) or len(it)<2 or it[0][0]!='l' or it[1][0]!='c':continue
    c=it[0][1];angle=lambda v:(math.degrees(math.atan2(v.x-c.x,-(v.y-c.y)))+360)%360
    # A closed path ends in a radial line; an implicit closure ends in a curve.
    x=angle(it[0][-1]);y=angle(it[-1][1] if it[-1][0]=='l' else it[-1][-1]);mid=angle(it[1][-1])
    x,y,mid=(round(v/30)*30%360 for v in (x,y,mid))
    if (mid-x)%360>(y-x)%360:x,y=y,x
    # For a two-item 60-degree fan, the ending curve point is the other edge.
    if len(it)==2 and (y-x)%360>180:x,y=y,x
    glyphs.append((c,(x,y)))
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
     glyphs.remove(match)
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=(end-start)%360,verified=True,source=f'{name} original 2E/{edition} p.1 diagram mount {n}')))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate(tracks)]
   assert all(len(t)==8 for t in ordinary)
   assert sum(s['boxes'] for s in systems)==count,(name,count,sum(s['boxes'] for s in systems))
   if not lcv:assert used|set(unused)==set(groups) and not glyphs
   overrides={}
   for sec,ch in charts.items():
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='structure':ids=['primary_structure']
     elif token=='side_thrust':ids=[sec+'_thrust'] if karus else ['port_thrust','starboard_thrust']
     elif token=='side_structure':ids=[sec+'_structure']
     elif token in ('retro_thrust','main_thrust'):ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='jump_engine':ids=['jump_aft_centre']
     elif token=='cargo':ids=['cargo_a']
     elif token=='hangar' and laca:ids=['hangar_pod' if sec=='aft' else 'hangar']
     elif token=='forward_weapon':ids=['w_01']
     elif token=='side_weapon':ids=['w_02','w_03']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==sec]
     assert ids and set(ids)<=set(x['id'] for x in systems),(name,sec,token,ids)
     overrides[sec][token]=ids
   turn=(1,3) if lcv else (1,1)
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'light_combat' if lcv else 'capital' if karus else 'medium'},dataRevision=1,source=dict(publication=name+' — '+('Raiders II' if edition=='RP2' else 'Variants-4'),revision=f'Version {version}: 2E/{edition}',page=1,archiveMember=member,sha256=digest,classification='official-aog' if edition=='RP2' else 'expanded-official'),serviceYear=year,combatPoints=points,rammingFactor=270 if karus else 50 if laca else 30 if shon else 40,jumpDelay=32 if karus else None,initiativeBonus=0 if karus else -4 if laca else 8 if shon else 14,extraPower=0,sensorStrength=5 if karus or family=='tarn' else 4 if laca else 3,engineEfficiency=dict(power=2 if lcv else 3,thrust=1),accelerationCost=2 if lcv else 3,pivotCost=[1,1] if shon else [2,2] if lcv else [3,3],rollCost=[1,1] if lcv else [2,2],turnCost=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnDelay=[math.ceil(j*turn[0]/turn[1]) for j in range(1,13)],turnCostRatio=dict(zip(['numerator','denominator'],turn)),turnDelayRatio=dict(zip(['numerator','denominator'],turn)),defence=dict(forward=14 if karus else 12 if laca else 10 if shon else 9,aft=14 if karus else 12 if laca else 10 if shon else 9,port=16 if karus else 15 if laca else 12 if shon else 11,starboard=16 if karus else 15 if laca else 12 if shon else 11),shuttles=len(tracks),hangarRate=6 if karus else 7 if laca else 0,hangar=dict(fighters=6 if karus else 12 if laca else 0,shuttles=len(tracks)),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=count,sourceSha256=digest),scsImage=f'/images/narn-{key}-v{version}-schematic.svg',selectable=False,automaticCombatReady=False)
   if ordinary:
    h['hangar'].update(shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8)
    h['smallCraftDamageTracks']=dict(ordinaryShuttles=ordinary);h['damageDiagram']['smallCraftBoxes']=8*len(tracks)
   if karus or laca:
    h['servicePeriod']=dict(start=2244,end=None)
    h['specialNotes']=[f'Printed early-service {year}–2243 light particle refit costs {430 if karus else 280} CP. Current record is the later pulse configuration.']
   if karus:
    h['limitedDeploymentPercent']=33;h['specialNotes'].append('Limited Availability (33%)')
   if laca:
    h['hangar']['allowedFighterClass']='medium fighter'
    # The schema supports typed ordinary shuttle slots but not cargo craft in
    # independent bays. Preserve the physical shuttle slot and source track,
    # explicitly block activation rather than pretend it is an ordinary shuttle.
    h['hangar']['bays']=[dict(systemId='hangar',section='forward',capacity=1,launchRate=1,fighters=0,shuttles=1),dict(systemId='hangar_pod',section='aft',capacity=12,launchRate=6,fighters=12,shuttles=0,allowedFighterClasses=['medium fighter'],fighterRestriction='12 Medium Fighters')]
    h['specialNotes']+=['Primary hangar: 1 Cargo Shuttle, no weapons, thrust 4, armour 1, defence 10/12. Pending schema/runtime uses the printed shuttle slot as structural data only. Pod hangar: 12 Medium Fighters.']
    h['sourceMechanics']=[dict(id='cargo-shuttle-independent-bay',kind='mechanic',description='Represent and operate the unarmed cargo shuttle in a separate one-slot forward hangar, alongside the 12 medium fighter aft pod hangar; cargo transfers and craft occupancy/loss/recovery must use correct bay.',sourceReference="Raiders II Privateer T'Laca p.1; Compendium Cargo Shuttles and Hangars")]
   if lcv:
    h['atmosphericCapable']=True
    if not shon:h['agile']=True
    h['specialNotes']=['Atmospheric Capable','One complete configuration selected from multi-unit original; remaining printed diagrams are not part of this hull. Single all-aspect hit table.']
    if not shon:h['specialNotes'].append('Agile Ship; V4 publication versus extended web edition provenance not yet distinguished; included conservatively as Expanded Official.')
    if key=='dtarn-attack':h['deployment']='Rare'
    # No fake ordinary engines, thrusters, command or sensor tracks.
    h['sourceMechanics']=[dict(id=id,kind='mechanic',description=desc,sourceReference=f'Kitchen Sink 9.1.4 Light Combat Vessel; original {name} 2E/{edition} p.1') for id,desc in [('lcv-control','Combined control: Sensor criticals; destroyed sensor but separate C&C critical once, no automatic command loss.'),('lcv-drive','Combined drive applies thrust in any direction; Engine criticals; no overthrust.'),('lcv-ew','All but two EW points must be used offensively.'),('lcv-damage','Single hit location chart all directions, only weapon called shots, reactor shutdown without hull destruction or overload.')]]
    if shon:h['specialNotes'].append('Sheet prints pivot and roll 1+1; preserve until general LCV agility/printed notation is reconciled.')
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   if karus:
    review=f'Original Privateer LKarus Raider Cruiser v1 2E/RP2 reopened, rendered and compared to printed class, service 2231, 450 CP pulse configuration (servicePeriod 2244 onward), 270 ramming, 32 jump delay, turn and delay 1x, accel 3, pivot 3+3, roll 2+2, defence 14/16, engine 3/1 with 12 free thrust, sensor 5/3 power, power and initiative 0, limited availability 33%, six fighters and two ordinary eight-box shuttles. Reviewed all eight numbered mounts, their original arc glyph vectors, individual armour and hit charts. All 475 hull boxes and 16 shuttle boxes assigned once to original coordinates; two-box historic inset excluded. Cargo A ten boxes transfer rate 2; jump drive aft per printed chart. Existing weapon, cargo, movement and jump mechanics. Original converter exports both SVGs. Historical 430 CP refit remains separate; no model or live gameplay acceptance claimed.'
    (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
   print(f'{name}: {count} hull boxes, {len(mounts)} weapon mounts, '+('source-reviewed' if karus else 'development only'))
  font_args=[]
  if karus or laca:
   # Myriad Roman is present in the original; use Myriad first and a
   # metrically reasonable fallback when it is not installed. Outlined
   # static artwork always retains the original glyph shapes.
   font_map=d/'font-map.json';font_map.write_text(json.dumps({'Myriad':'Myriad Pro, Arial, sans-serif'}))
   font_args=['--font-map',str(font_map)]
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v{version}-schematic.svg'),'--report',str(d/'conversion-report.json')]+font_args,check=True)
