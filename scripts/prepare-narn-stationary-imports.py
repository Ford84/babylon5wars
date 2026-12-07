"""Source-reviewed Narn batch 13 stationary base and satellite development bundles. No runtime registration here.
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
# Stationary source records are intentionally disabled. The legacy schema
# requires mobile-shaped numeric fields; their non-operative adapter values
# are explicitly documented as such in sourceMechanics.printedData.
specs=[
 ("jadul","Ja'Dul Civilian Starbase","ja'dul civilian starbase",'87c8e445bbb1e4f84d2d4d3916d3b1ca89fea1d9e826f1c423fc1d62e23e57e8',2242,1500,520),
 ("jastat","Ja'Stat Warbase","ja'stat starbase",'355c407f9797fa1751e991065053c53458e124b93e2878a768a5e56cba071a91',2243,5000,650),
 ("tgan","T'Gan Orbital Satellite","t'gan osat",'59edef437711f7322a3770bb35417f8d6a9d7c59c721296888434b0fdb1c9005',2242,225,20)]
with zipfile.ZipFile(archive) as z:
 for i,(key,name,stem,digest,year,points,ramming) in enumerate(specs):
  member=f'Narn (official)/Ships of the Fleet/narn {stem}.pdf';pdf=z.read(member)
  assert hashlib.sha256(pdf).hexdigest()==digest
  rid=f'narn-{key}-v2-2e-sf';d=output/f'{i:02d}-{key}';d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
  dul=key=='jadul';stat=key=='jastat';base=dul or stat
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   page=doc[0];assert len(doc)==1 and tuple(page.rect)==(0,0,612,792) and page.rotation==0
   groups=group_cells(page);txt=page.get_text();assert f'In Service: {year}' in txt and f'Point Value: {points}' in txt
   assert 'Turn Cost:' in txt and 'N/A' in txt
   assert sum(map(len,groups.values()))==[672,1168,304][i]
   h='heavy-laser-cannon';a='twin-array';l='light-pulse-cannon';p='heavy-pulse-cannon';m='mag-gun';t='ion-torpedo';e='energy-mine';u='pulsar-mine'
   # Section arcs are shared by weapons on the relevant structure block.
   # Base armour is inherited from section, not separately invented.
   secdata={}
   if dul:
    secdata={'forward':(11,3,(300,60),(309.25,)), 'port':(24,3,(180,300),(523.,)), 'starboard':(25,3,(60,180),(523.,)), 'primary':(14,5,(0,360),(412.75,426.25))}
    weapons=[(1,1,h,'forward'),(36,2,h,'port'),(35,3,h,'starboard')]
    weapons += [(g,n,a,sec) for gs,ns,sec in [([7,8,9],[4,5,6],'forward'),([15,16,22],[7,8,9],'port'),([17,18,23],[10,11,12],'starboard'),([33,34,39],[13,14,15],'primary')] for g,n in zip(gs,ns)]
    weapons += [(g,n,l,sec) for g,n,sec in [(2,16,'forward'),(3,17,'forward'),(27,18,'port'),(29,19,'port'),(26,20,'starboard'),(28,21,'starboard')]]
    reactors=[(12,'forward'),(37,'port'),(38,'starboard'),(21,'primary')]
    cargo=[(10,'forward','a',4),(31,'port','b',4),(32,'starboard','c',4),(30,'primary','d',2)]
    bays=[(13,'forward'),(40,'port'),(41,'starboard')]
    defs=[S(19,'sensors','sensor','primary',5,8,3),S(20,'command','command','primary',5)]
    tracks=[4,5,6];expected=(671,878,21,23)
    side=chart([(3,'twin_array'),(5,'light_pulse_cannon'),(7,'heavy_laser_cannon'),(9,'cargo'),(10,'reactor'),(18,'section_structure'),(20,'primary')])
    charts={k:side for k in secdata if k!='primary'}
    charts['primary']=chart([(10,'primary_structure'),(12,'cargo'),(14,'twin_array'),(16,'sensors'),(18,'reactor'),(20,'command')])
   elif stat:
    secdata={'forward':(24,5,(270,90),(298.,)), 'forward_port':(45,5,(240,30),(453.25,)), 'forward_starboard':(44,5,(330,120),(448.75,)), 'aft_port':(59,5,(120,300),(622.,)), 'aft_starboard':(60,5,(60,240),(622.,)), 'primary':(37,6,(0,360),(388.,))}
    weapons=[]
    for j,(sec,gs) in enumerate([
     ('forward',[13,16,1,2,5,6,14,15]),
     ('forward_port',[25,28,10,36,39,47,18,23]),
     ('forward_starboard',[26,27,11,33,38,46,17,22]),
     ('aft_port',[72,77,61,73,67,68,55,76]),
     ('aft_starboard',[66,78,58,69,64,65,50,54])]):
     for g,n,w in zip(gs,[1+j,6+j,11+j,16+j,21+2*j,22+2*j,31+2*j,32+2*j],[m,p,h,t,a,a,l,l]):weapons.append((g,n,w,sec))
    weapons += [(g,n,e,'primary') for g,n in [(51,41),(48,42),(52,43),(49,44),(53,45)]]
    weapons += [(56,46,u,'primary'),(57,47,u,'primary')]
    reactors=[(19,'forward'),(31,'forward_port'),(32,'forward_starboard'),(62,'aft_port'),(63,'aft_starboard'),(42,'primary')]
    cargo=[(21,'forward','a',3),(34,'forward_port','b',3),(35,'forward_starboard','c',3),(70,'aft_port','d',3),(71,'aft_starboard','e',3)]
    bays=[(12,'forward'),(20,'forward_port'),(43,'forward_starboard'),(75,'aft_port'),(74,'aft_starboard')]
    defs=[S(29,'sensors','sensor','primary',6,8,4),S(30,'sensors_2','sensor','primary',6,8,4),S(40,'command','command','primary',6),S(41,'command_2','command','primary',6)]
    tracks=[3,4,7,8,9];expected=(1160,1448,47,32)
    side=chart([(1,'mag_gun'),(2,'heavy_pulse_cannon'),(3,'heavy_laser_cannon'),(4,'ion_torpedo'),(5,'twin_array'),(6,'light_pulse_cannon'),(8,'cargo'),(9,'reactor'),(10,'hangar'),(18,'section_structure'),(20,'primary')])
    charts={k:side for k in secdata if k!='primary'}
    charts['primary']=chart([(11,'primary_structure'),(12,'pulsar_mine'),(13,'energy_mine'),(16,'sensors'),(18,'reactor'),(20,'command')])
   else:
    # Four identical OSATs on the sheet. First diagram is authoritative
    # for this record; other three are not additional damage tracks.
    defs=[W(3,1,t,'primary',3),W(4,2,t,'primary',3),W(17,3,l,'primary',2),W(18,4,l,'primary',2),W(1,5,e,'primary',2),S(7,'primary_structure','structure','primary',4),S(15,'pivot_thruster','thruster','primary',3),S(11,'sensors','sensor','primary',4,6,2),S((9,13),'reactor','reactor','primary',4)]
    arcs={1:(270,90),2:(270,90),3:(180,0),4:(0,180),5:(270,90)}
    tracks=[];bays=[];expected=(76,76,5,0)
    single=chart([(9,'primary_structure'),(11,'thruster'),(13,'ion_torpedo'),(15,'light_pulse_cannon'),(17,'sensors'),(19,'reactor'),(20,'energy_mine')])
    charts={k:single for k in ('forward','aft','port','starboard','primary')}
   used=set();systems=[];mounts=[];megaboxes={}
   large={tuple(round(v,4) for v in x['rect']) for x in page.get_drawings() if x.get('fill') and min(x['fill'])>=.95 and abs(x['rect'].width-13.5)<.035 and abs(x['rect'].height-13.5)<.035}
   if base:
    arcs={n:secdata[sec][2] for g,n,w,sec in weapons}
    defs += [W(g,n,w,sec,secdata[sec][1]) for g,n,w,sec in weapons]
    defs += [S(g,sec+'_structure','structure',sec,arm) for sec,(g,arm,arc,ys) in secdata.items()]
    defs += [S(g,'reactor' if sec=='primary' else sec+'_reactor','reactor',sec,secdata[sec][1]) for g,sec in reactors]
    defs += [S(g,'cargo_'+label,'cargo',sec,secdata[sec][1],rate) for g,sec,label,rate in cargo]
    defs += [S(g,'hangar_'+sec,'hangar',sec,secdata[sec][1],6) for g,sec in bays]
    # Mandatory legacy forward/aft chart slots. The aft slot does NOT
    # pretend there is a separate aft physical section on either base.
    charts['aft']=[[1,20,'primary']]
   def boxes(g,id,extra=()):
    indices=g if isinstance(g,tuple) else (g,)
    for k in indices:assert k not in used;used.add(k)
    rects=sorted([c for k in indices for c in groups[k]]+list(extra),key=lambda c:(round(c[1],2),c[0]))
    return [dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(rects)]
   for g,id,kind,sec,arm,icon,power,w,n in defs:
    extra=[]
    if base and kind=='structure':
     gr=groups[g];x0=min(c[0] for c in gr);x1=max(c[2] for c in gr);ys=secdata[sec][3]
     extra=[c for c in large if c[0]>=x0-.1 and c[2]<=x1+.1 and any(abs(c[1]-y)<.1 for y in ys)]
     assert len(extra)==(8 if dul and sec=='primary' else 7 if stat and sec=='primary' else 5)
    track=boxes(g,id,extra);rows=[];ys=[]
    for box in track:
     y=box['rect'][1]
     if not ys or abs(ys[-1]-y)>.04:rows.append(1);ys.append(y)
     else:rows[-1]+=1
    s=dict(id=id,kind=kind,section=sec,armour=arm,verified=True,boxes=len(track),rows=rows,damageBoxes=track)
    if extra:megaboxes[id]=[x['id'] for x in track if x['rect'][2]-x['rect'][0]>10]
    if icon is not None:s['iconValue']=icon
    if power is not None:s['powerRequired']=power
    if kind=='sensor':s['sensorStrength']=icon
    if kind=='cargo':s['transferRate']=icon
    if w:
     s.update(weaponCardId=w,mountNumber=n);start,end=arcs[n];coverage=end-start if end-start==360 else (end-start)%360
     mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=len(track),arc=dict(start=start,end=end,coverageDegrees=coverage,verified=True,source=f'{name} original 2E/SF p.1 '+('section arc '+sec if base else f'weapon {n} glyph'))))
    systems.append(s)
   ordinary=[boxes(g,f'shuttle_{j+1}') for j,g in enumerate(tracks)]
   assert all(len(t)==8 for t in ordinary)
   if base:assert used==set(groups)
   num=sum(s['boxes'] for s in systems);mega=sum(map(len,megaboxes.values()));hp=num+9*mega
   assert (num,hp,len(mounts),mega)==expected,(name,num,hp,len(mounts),mega,expected)
   overrides={}
   for sec,ch in charts.items():
    physical_section=sec if base else 'primary'
    overrides[sec]={}
    for _,_,token in ch:
     if token=='primary':continue
     if token=='section_structure':ids=[sec+'_structure']
     elif token in ('reactor','cargo','hangar','command','sensors'):
      ids=[s['id'] for s in systems if s['kind']==('sensor' if token=='sensors' else token) and s['section']==physical_section]
     elif token=='thruster':ids=['pivot_thruster']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token.replace('_','-') and s['section']==physical_section]
     assert ids and set(ids)<=set(x['id'] for x in systems),(name,sec,token,ids)
     overrides[sec][token]=ids
   sourceRef=f'{name} Version 2: 2E/SF p.1; Rules Compendium Bases / Orbital Satellites; Kitchen Sink 9.4 / 9.8'
   def mechanic(id,description,printedData=None):
    v=dict(id=id,kind='mechanic',description=description,sourceReference=sourceRef)
    if printedData is not None:v['printedData']=printedData
    return v
   rules=[mechanic('stationary-platform','Implement immobile platform deployment, initiative and movement phase, without an invented engine or mobile thrust. Legacy movement values are disabled schema adapters only.',dict(turnCost=None,turnDelay=None,accelerationCost=None,pivotCost=None,rollCost=None,engineEfficiency=None,initiativeBonus=None if base else 12,adapterOnly=True))]
   if base:
    rules += [mechanic('base-megabox-damage','Every marked 10-point structure megabox is a single source rectangle representing ten hits, not one; partial marking and exact damage accounting required.',dict(physicalBoxes=num,damagePoints=hp,megaboxValue=10,megaboxIdsBySystem=megaboxes)),
     mechanic('base-section-arcs','Target owner chooses eligible section for all weapons from one attacking unit; primary if no facing section; section arc applies to every mounted weapon; preserve odd-sided piercing choices and base called-shot rules.',dict(sections={k:dict(arcStart=v[2][0],arcEnd=v[2][1],armour=v[1]) for k,v in secdata.items()},legacyAftChartAdapter=True)),
     mechanic('base-reactor-network','Each section has its own reactor. Pool transferable power until critical or destruction; local loss, local explosion, half-damage critical modifier, natural 20 isolation. Independent arrays and command damage.',dict(reactors=[s['id'] for s in systems if s['kind']=='reactor'])),
     mechanic('base-stability-rotation','Scenario-selected fixed/rotating base, rotation direction, stable platform immunities and ballistic range; no mobile manoeuvring.')]
   else:
    rules += [mechanic('osat-pivot','Pivot only, no thrust expenditure; over half thruster damage restricts to one facing per turn, no other thruster criticals.',dict(pivotSystem='pivot_thruster',thrustRating=None,boxes=6)),
     mechanic('osat-control','No C&C or engine; planet-controlled, open-space or automatic command modes and deactivation; fixed satellite deployment and no speed-based initiative penalty.')]
   h=dict(schemaVersion=2,id=rid,name=name,faction='Narn Regime',**{'class':'enormous' if base else 'osat'},dataRevision=1,source=dict(publication=name+' — Ships of the Fleet',revision='Version 2: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog'),serviceYear=year,combatPoints=points,rammingFactor=ramming,jumpDelay=None,initiativeBonus=0 if base else 12,extraPower=0,sensorStrength=8 if dul else 16 if stat else 6,engineEfficiency=dict(power=1,thrust=1),accelerationCost=0,pivotCost=None,rollCost=None,turnCost=[0]*12,turnDelay=[0]*12,defence=dict(forward=20 if base else 10,aft=20 if base else 10,port=20 if base else 10,starboard=20 if base else 10),shuttles=len(tracks),hangarRate=len(bays)*6,hangar=dict(fighters=len(bays)*6,shuttles=len(tracks)),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=list(dict.fromkeys(s['section'] for s in systems))),hitCharts=charts,hitLocationOverrides=overrides,damageDiagram=dict(status='source-physical-geometry-development-only',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=num,sourceSha256=digest),scsImage=f'/images/narn-{key}-v2-schematic.svg',selectable=False,automaticCombatReady=False,sourceMechanics=rules,specialNotes=['Printed manoeuvring and engine efficiency N/A. Numeric movement adapter fields are not source ratings; never activate until stationary rules implemented.'])
   if base:
    h['specialNotes']+=['Initiative N/A. Physical megabox count is not damage-point capacity; exact per-system ten-point cells retained in sourceMechanics.', 'Legacy aft chart is a schema adapter only, not a real facing section.']
    h['hangar'].update(shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8,bays=[dict(systemId='hangar_'+sec,section=sec,capacity=7,launchRate=6,fighters=6,shuttles=1,**({'allowedFighterClasses':['light fighter','medium fighter'],'fighterRestriction':'6 Medium Fighters'} if dul else {})) for g,sec in bays])
    if dul:h['hangar']['allowedFighterClass']='medium fighter'
    h['smallCraftDamageTracks']=dict(ordinaryShuttles=ordinary);h['damageDiagram']['smallCraftBoxes']=8*len(tracks)
   else:h['specialNotes']+=['Four identical satellites printed, 225 CP each. This record owns only the top-left physical diagram. No engine, no C&C; thruster marked N/A.']
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   print(f'{name}: {num} physical hull cells, {hp} hull damage points, {mega} megaboxes, {len(mounts)} weapons; development only')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{key}-live.svg'),'--schematic',str(d/f'narn-{key}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
