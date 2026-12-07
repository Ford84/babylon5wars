"""Reproduce reviewed satellite bundles. No weapon substitution or invented systems."""
import collections, hashlib, json, pathlib, shutil, subprocess, sys, zipfile
import fitz
root=pathlib.Path(__file__).resolve().parents[1]
output=pathlib.Path(sys.argv[1]); output.mkdir(parents=True,exist_ok=True)
narn=pathlib.Path(sys.argv[2])
scratch=output.parent/'narn-source-reproduction'
subprocess.run([sys.executable,str(root/'scripts/prepare-narn-stationary-imports.py'),str(narn),str(scratch)],check=True)
d=output/'narn-tgan-v2-2e-sf';shutil.copytree(scratch/'02-tgan',d)
h=json.loads((d/'ship.json').read_text())
pending=root/'ship-imports-pending'/h['id']
original=json.loads((pending/'ship.source.json').read_text())
for k,v in h.items(): assert original[k]==v,(k,'source transcription differs')
def normalise(h):
 h['unmanned']=True
 for k in ('hitCharts','hitLocationOverrides'): h[k]={'primary':h[k]['primary']}
 h['damageDiagram']['status']='source-vector-transcribed-reviewed'
 h['modelDeferred']=True
 h['specialNotes']=['No printed engine or manoeuvre ratings. Zero-valued movement fields and 1:1 engine ratio are non-operative schema adapters. One satellite per record; first printed diagram only.','Unmanned satellite; open-space or planetary control. Scenario-programmed autonomous fire and cargo deployment are not enabled.']
 for m in h['sourceMechanics']:
  if m['id']=='stationary-platform':m['description']='Immobile deployment and initiative without mobile thrust or engine; non-operative movement adapters.'
  if m['id']=='osat-control':m['description']='Unmanned open-space and planetary command modes; loss of command disables weapons and pivot.'
 return h
def save(d,h,review):
 (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
 (d/'source-review.json').write_text(json.dumps({'sourceSha256':h['source']['sha256'],'sourceReview':review},indent=2)+'\n')
save(d,normalise(h),'Compared original 2E/SF T’Gan sheet: 225 CP, 2242, defence 10, EW 6, initiative +12, ramming 20, five weapons, 76 individual cells in first of four identical diagrams, primary hit chart. Printed arcs, armour and damage tracks unchanged from verified source transcription. Compendium printed p170 and Kitchen Sink 9.8 support stationary operations, combat pivots, control and tow restrictions.')
# Reuse the exact source-cell extraction algorithm from the Narn converter,
# not its top-level batch execution.
code=(root/'scripts/prepare-narn-stationary-imports.py').read_text()
ns={}
exec(code[code.index('def group_cells('):code.index('# Stationary source records')],ns)
group_cells=ns['group_cells']; chart=ns['chart']
specs={
 'centauri':dict(id='centauri-phalanx-v2-2e-sf',name='Phalanx Orbital Satellite',faction='Centauri Republic',member='Ships of the Fleet/centauri phalanx osat.pdf',sha='1702cecd85ecbab5c8c6bca68f0bbdc67baaf97b72d56651c16acf035d6dbf32',year=2210,cp=250,ram=20,initiative=12,defence=9,ew=8,total=70,defs=[(1,'battle-laser',4,270,90,6),(2,'battle-laser',4,270,90,6),(15,'twin-array',3,180,0,6),(16,'twin-array',3,0,180,6)],systems=[(5,'primary_structure','structure',5,26,None,None),(9,'sensors','sensor',5,7,8,2),((7,11),'reactor','reactor',5,7,None,None),(13,'pivot_thruster','thruster',4,6,None,None)],hits=[(9,'primary_structure'),(11,'thruster'),(14,'battle_laser'),(16,'twin_array'),(18,'sensors'),(20,'reactor')]),
 'minbari':dict(id='minbari-sheganna-v2-2e-sf',name='Sheganna Orbital Satellite',faction='Minbari',member='Minbari/Ships of the Fleet/minbari sheganna osat.pdf',sha='6b0116261e4f9d05bc4c20f3cd3afa05261c027f6e5c806a8949a2244307b841',year=2070,cp=300,ram=30,initiative=13,defence=9,ew=8,total=106,defs=[(1,'neutron-laser',4,270,90,10),(3,'fusion-cannon',3,270,90,8),(4,'fusion-cannon',3,270,90,8),(15,'fusion-cannon',2,180,0,8),(16,'fusion-cannon',2,0,180,8)],systems=[(7,'primary_structure','structure',4,35,None,None),(9,'reactor','reactor',4,9,None,None),(11,'sensors','sensor',4,7,8,2),(13,'jammer','jammer',3,6,None,3),(19,'pivot_thruster','thruster',4,7,None,None)],hits=[(9,'primary_structure'),(12,'thruster'),(13,'neutron_laser'),(15,'fusion_cannon'),(17,'sensors'),(19,'reactor'),(20,'jammer')])
}
for arg in sys.argv[3:]:
 key,filename=arg.split('=',1); s=specs[key]
 with zipfile.ZipFile(filename) as z:
  matches=[n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower()==s['member'].split('/')[-1].lower() and '__MACOSX' not in pathlib.PurePosixPath(n).parts]
  assert len(matches)==1,matches
  pdf=z.read(matches[0])
 assert hashlib.sha256(pdf).hexdigest()==s['sha'],'Original member digest mismatch'
 d=output/s['id'];d.mkdir();(d/'source.pdf').write_bytes(pdf)
 with fitz.open(stream=pdf,filetype='pdf') as doc:
  page=doc[0];assert tuple(page.rect)==(0,0,612,792) and len(doc)==1
  g=group_cells(page);assert sum(map(len,g.values()))==4*s['total']
  used=set();systems=[];mounts=[]
  def track(idx,id,kind,arm,n,icon=None,power=None):
   idx=idx if isinstance(idx,tuple) else (idx,)
   for i in idx:assert i not in used;used.add(i)
   cells=sorted([v for i in idx for v in g[i]],key=lambda v:(round(v[1],2),v[0]))
   assert len(cells)==n,(id,len(cells),n)
   rows=[];ys=[]
   for c in cells:
    if not ys or abs(c[1]-ys[-1])>.04:ys.append(c[1]);rows.append(1)
    else:rows[-1]+=1
   t=dict(id=id,kind=kind,section='primary',armour=arm,verified=True,boxes=n,rows=rows,damageBoxes=[dict(id=f'{id}:{j+1}',rect=list(c)) for j,c in enumerate(cells)])
   if icon is not None:t['iconValue']=icon
   if power is not None:t['powerRequired']=power
   if kind=='sensor':t['sensorStrength']=icon
   systems.append(t);return t
  for n,(i,w,arm,start,end,count) in enumerate(s['defs'],1):
   id=f'w_{n:02d}';t=track(i,id,'weapon',arm,count);t.update(weaponCardId=w,mountNumber=n)
   mounts.append(dict(id=id,mountNumber=n,weaponId=w,section='primary',armour=arm,damageBoxes=count,arc=dict(start=start,end=end,coverageDegrees=180,verified=True,source=s['name']+' original SCS weapon glyph')))
  for i,id,kind,arm,n,icon,power in s['systems']:track(i,id,kind,arm,n,icon,power)
  assert sum(t['boxes'] for t in systems)==s['total']
  # Assert first of the four physical diagrams, not a mixture of copies.
  assert all(c['rect'][2]<306 and c['rect'][3]<460 for t in systems for c in t['damageBoxes'])
  overrides={}
  for _,_,token in chart(s['hits']):
   overrides[token]=[t['id'] for t in systems if t['id']==token or (token=='thruster' and t['kind']=='thruster') or t.get('weaponCardId')==token.replace('_','-')]
   assert overrides[token],token
  a=json.loads((output/'narn-tgan-v2-2e-sf'/'ship.json').read_text())
  a.update(id=s['id'],name=s['name'],faction=s['faction'],source=dict(publication=s['name']+' — Ships of the Fleet',revision='Version 2: 2E/SF',page=1,archiveMember=matches[0],sha256=s['sha'],classification='official-aog'),serviceYear=s['year'],combatPoints=s['cp'],rammingFactor=s['ram'],initiativeBonus=s['initiative'],sensorStrength=s['ew'],defence={k:s['defence'] for k in ['forward','aft','port','starboard']},weapons=[dict(id=w,mounts=n) for w,n in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=mounts,scs=dict(systems=systems,sections=['primary']),hitCharts={'primary':chart(s['hits'])},hitLocationOverrides={'primary':overrides},damageDiagram=dict(status='source-vector-transcribed-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=s['total'],sourceSha256=s['sha']),scsImage='/images/'+s['id'].replace('-v2-2e-sf','-v2-schematic')+'.svg')
  for m in a['sourceMechanics']:
   m['sourceReference']=s['name']+' original Ships of the Fleet sheet; Compendium p170; Kitchen Sink 9.8'
   if m['id']=='stationary-platform':m['printedData']['initiativeBonus']=s['initiative']
   if m['id']=='osat-pivot':m['printedData']['boxes']=next(t['boxes'] for t in systems if t['kind']=='thruster')
  stem=a['scsImage'].split('/')[-1]
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/stem.replace('-v2-schematic','-live')),'--schematic',str(d/stem),'--report',str(d/'conversion-report.json')],check=True)
  save(d,a,'Reviewed original four-copy satellite SCS: service date, points, defence, initiative, ramming, sensor rating, weapon cards and arc glyphs, armour, exact first-diagram cells and printed d20 chart. Source member SHA-256 checked; shared stationary and unmanned satellite mechanics, no invented engine or C&C.')
