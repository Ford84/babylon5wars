"""Prepare source-backed Earth Alliance Stage 3 bundles; never activate automatically.
Usage: python scripts/prepare-earth-light-imports.py earth_official.zip OUTPUT
Original PDF stays local. Uses canonical converter and exact source digests.
"""
import collections, hashlib, json, math, pathlib, subprocess, sys, zipfile
import fitz
ROOT=pathlib.Path(__file__).resolve().parents[1]
SPECS=json.loads((ROOT/'ship-imports/earth-stage3/source-specs.json').read_text())
def group_cells(page):
 cells={tuple(round(v,4) for v in d['rect']) for d in page.get_drawings() if d['type'] in ('f','fs') and d.get('fill') and min(d['fill'])>=.95 and any(abs(d['rect'].width-s)<.035 and abs(d['rect'].height-s)<.035 for s in (6.75,9,8.4375))}
 unseen=set(cells);groups=[]
 while unseen:
  a=min(unseen);unseen.remove(a);g=[a]
  for c in g:
   width=c[2]-c[0]
   for v in list(unseen):
    if abs(v[2]-v[0]-width)>.04:continue
    h,k=abs(v[0]-c[0]),abs(v[1]-c[1])
    if (abs(h-width)<.04 and k<width-.12) or (abs(k-width)<.04 and h<width-.12):unseen.remove(v);g.append(v)
  groups.append(sorted(g,key=lambda v:(round(v[1],2),v[0])))
 groups.sort(key=lambda g:(round(min(c[1] for c in g),2),min(c[0] for c in g)))
 return dict(enumerate(groups,1))
def prepare(archive,out):
 assert fitz.VersionBind=='1.26.7'
 with zipfile.ZipFile(archive) as z:
  for spec in SPECS:
   key=spec['key'];member='Ships of the Fleet/earth '+spec['stem']+'.pdf';pdf=z.read(member);digest=hashlib.sha256(pdf).hexdigest()
   assert digest==spec['sha256'],(member,'wrong source revision')
   rid=f'earth-{key}-v{spec["rev"]}-2e-sf';d=out/rid;d.mkdir(parents=True,exist_ok=True);(d/'source.pdf').write_bytes(pdf)
   with fitz.open(stream=pdf,filetype='pdf') as doc:
    assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
    g=group_cells(doc[0]);assert len(g)==spec['groups'] and sum(map(len,g.values()))==spec['total'],key
   used=set();systems=[];mounts=[]
   def boxes(groups,id):
    assert not used.intersection(groups);used.update(groups)
    rects=sorted([r for n in groups for r in g[n]],key=lambda r:(round(r[1],2),r[0]))
    return [dict(id=f'{id}:{i+1}',rect=list(r)) for i,r in enumerate(rects)]
   def system(group,id,kind,sec,arm,icon=None,power=None,**extra):
    track=boxes([group],id);rows=[];ys=[]
    for b in track:
     y=b['rect'][1]
     if not ys or abs(y-ys[-1])>.04:ys.append(y);rows.append(1)
     else:rows[-1]+=1
    r=dict(id=id,kind=kind,section=sec,armour=arm,verified=True,boxes=len(track),rows=rows,damageBoxes=track,**extra)
    if icon is not None:r['iconValue']=icon
    if power is not None:r['powerRequired']=power
    if kind=='sensor':r['sensorStrength']=icon
    if kind=='cargo':r['transferRate']=icon
    systems.append(r);return r
   for s in spec['systems']:system(*s)
   for group,n,id,sec,arm,start,end in spec['weapons']:
    sid=f'w_{n:02d}';r=system(group,sid,'weapon',sec,arm,weaponCardId=id,mountNumber=n)
    mounts.append(dict(id=sid,mountNumber=n,weaponId=id,section=sec,armour=arm,damageBoxes=r['boxes'],arc=dict(start=start,end=end,coverageDegrees=(end-start)%360 or 360,verified=True,source=f'{spec["name"]} v{spec["rev"]} 2E/SF p1 mount {n} printed arc glyph')))
   ordinary=[boxes([n],f'shuttle_{j+1}') for j,n in enumerate(spec['craft'])];assert all(len(t)==10 for t in ordinary)
   magazines=[dict(mountId=f'w_{n:02d}',capacity=20,damageBoxes=boxes(groups,f'missiles_{n}')) for n,groups in spec['mag']];assert all(len(t['damageBoxes'])==20 for t in magazines)
   assert used==set(g)
   charts={};overrides={}
   for sec,entries in spec['charts'].items():
    low=1;charts[sec]=[];overrides[sec]={}
    for hi,token in entries:
     tok=token.replace('-','_');charts[sec].append([low,hi,tok]);low=hi+1
     if token=='primary':continue
     if token in ['retro_thrust','main_thrust']:ids=[s['id'] for s in systems if s['id'].startswith(token)]
     elif token=='side_thrust':ids=['port_thrust','starboard_thrust']
     elif token=='jump_drive':ids=['jump_aft_centre']
     elif any(s['id']==token for s in systems):ids=[token]
     else:ids=[s['id'] for s in systems if s.get('weaponCardId')==token and s['section']==sec]
     assert ids,(key,sec,token);overrides[sec][tok]=ids
    assert low==21
   f,s=spec['defence'];ratio=lambda x:dict(numerator=x[0],denominator=x[1]);track=lambda x:[math.ceil(i*x[0]/x[1]) for i in range(1,13)]
   source=dict(publication='Agents of Gaming — Ships of the Fleet',revision=f'Version {spec["rev"]}: 2E/SF',page=1,archiveMember=member,sha256=digest,classification='official-aog')
   dependencies=[dict(id='interceptor-mk-i',kind='weapon',description='Mk-I interceptor modes and passive web; verify actual hull',sourceReference='Original SCS p1; 2E Compendium PDF pp38,73')]
   if magazines:dependencies.append(dict(id='class-s-missile-magazine',kind='mechanic',description='Printed magazine tracks, UI and critical integration require review',sourceReference='Original SCS p1; 2E Compendium PDF pp103–104',printedData=dict(magazines=magazines)))
   if key=='olympus':dependencies.append(dict(id='port-natural-twenty-command',kind='mechanic',description='Port natural 20 directly hits C&C; verify every damage path',sourceReference='Olympus Delta v3 2E/SF p1'))
   h=dict(schemaVersion=2,id=rid,name=spec['name'],faction='Earth Alliance',**{'class':spec['cls']},dataRevision=1,source=source,serviceYear=spec['year'],combatPoints=spec['cp'],rammingFactor=spec['ram'],jumpDelay=spec['jump'],initiativeBonus=spec['init'],extraPower=0,sensorStrength=spec['sensor'],engineEfficiency=dict(power=2,thrust=1),accelerationCost=2,pivotCost=[spec['pivot']]*2,rollCost=[spec['roll']]*2,turnCost=track(spec['turn']),turnDelay=track(spec['delay']),turnCostRatio=ratio(spec['turn']),turnDelayRatio=ratio(spec['delay']),defence=dict(forward=f,aft=f,port=s,starboard=s),shuttles=spec['shuttles'],hangarRate=spec['rate'],hangar=dict(fighters=spec['fighters'],shuttles=spec['shuttles'],shuttleThrust=3,shuttleArmour=1,shuttleDefence=[8,10],shuttleDamageBoxes=10),fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),scs=dict(systems=systems,sections=['forward','primary','aft']),hitCharts=charts,hitLocationOverrides=overrides,smallCraftDamageTracks=dict(ordinaryShuttles=ordinary),damageDiagram=dict(status='source-vector-transcribed-pending-import-verification',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=sum(s['boxes'] for s in systems),sourceSha256=digest,smallCraftBoxes=10*len(ordinary)),sourceMechanics=dependencies,scsImage=f'/images/earth-{key}-v{spec["rev"]}-schematic.svg',selectable=False,automaticCombatReady=False)
   (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   (d/'source-audit.json').write_text(json.dumps(dict(source=source,sourceTotal=spec['total'],hullBoxes=h['damageDiagram']['totalBoxes'],shuttleBoxes=10*len(ordinary),magazineBoxes=sum(m['capacity'] for m in magazines),magazines=magazines,activation='pending'),indent=2)+'\n')
   subprocess.run([sys.executable,str(ROOT/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'earth-{key}-live.svg'),'--schematic',str(d/pathlib.Path(h['scsImage']).name),'--report',str(d/'conversion-report.json')],check=True)
   print(key,digest,len(systems),'systems',len(mounts),'mounts',h['damageDiagram']['totalBoxes'],'hull boxes',10*len(ordinary),'shuttle boxes',sum(m['capacity'] for m in magazines),'magazine boxes')
if __name__=='__main__':prepare(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))
