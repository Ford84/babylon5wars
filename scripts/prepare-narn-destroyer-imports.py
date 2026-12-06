"""Build the first Narn bundles from the exact reviewed official PDF bytes.
Uses the existing import-scs.py and import-ship.mjs; never registers a hull itself.
"""
import hashlib
import json
import pathlib
import subprocess
import sys
import zipfile
import fitz

root=pathlib.Path(__file__).resolve().parents[1]
archive=pathlib.Path(sys.argv[1])
output=pathlib.Path(sys.argv[2])
source_dir=root/'docs/narn-phase-4'
expected={
 'rongoth':('3c4528883aa493f8dc2a3965e19d5c801efd9af6a09726524f6c1ab54887d318',317),
 'rothan':('9c56a81273e1ec919f84b6eb03bbe18a264e8b9b3e418ab2bd795b04a3244846',321),
}
assert fitz.VersionBind=='1.26.7'
with zipfile.ZipFile(archive) as z:
 for name,(digest,box_count) in expected.items():
  h=json.loads((source_dir/f'narn-{name}-v2-2e-sf.json').read_text())
  assert h['source']['sha256']==digest
  member=h['source']['archiveMember']
  candidates=[n for n in z.namelist() if pathlib.PurePosixPath(n).name.lower()==pathlib.PurePosixPath(member).name.lower() and not n.startswith('__MACOSX/')]
  pdfs=[z.read(n) for n in candidates]
  pdfs=[b for b in pdfs if hashlib.sha256(b).hexdigest()==digest]
  if not pdfs: raise ValueError('Original source PDF not available with expected digest: '+member)
  pdf=pdfs[0]
  d=output/name
  d.mkdir(parents=True,exist_ok=True)
  (d/'source.pdf').write_bytes(pdf)
  with fitz.open(stream=pdf,filetype='pdf') as doc:
   assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and doc[0].rotation==0
   p=doc[0]
   # Rematch the compact source draft to actual white vector fills, rather
   # than retaining rounded/compressed coordinates from the source inventory.
   cells={tuple(round(v,4) for v in x['rect']) for x in p.get_drawings() if x['type'] in ('f','fs') and x.get('fill') and min(x['fill'])>=.95 and abs(x['rect'].width-6.75)<.035 and abs(x['rect'].height-6.75)<.035}
   assert len(cells)==box_count+16
   remaining=set(cells)
   tracks=[s['damageBoxes'] for s in h['scs']['systems']]+h['smallCraftDamageTracks']['ordinaryShuttles']
   for track in tracks:
    for box in track:
     r=box['rect']
     near=[c for c in remaining if max(abs(a-b) for a,b in zip(c,r))<.06]
     if len(near)!=1: raise ValueError('Ambiguous source cell: '+box['id']+' '+str(r))
     box['rect']=list(near[0]);remaining.remove(near[0])
   assert not remaining
  h['scsImage']=f'/images/narn-{name}-v2-schematic.svg'
  h.pop('modelDeferred',None)
  h.pop('verification',None)
  h['hangar'].update(shuttleThrust=4,shuttleArmour=1,shuttleDefence=[10,12],shuttleDamageBoxes=8)
  for s in h['scs']['systems']:
   if 'weaponId' in s:s['weaponCardId']=s.pop('weaponId')
  if name=='rothan':h.update(variantOf='narn-rongoth-v2-2e-sf',deployment='Common',powerShortage=2)
  h['damageDiagram']['status']='source-vector-transcribed-reviewed'
  assert sum(s['boxes'] for s in h['scs']['systems'])==box_count
  assert h['selectable'] is False and h['automaticCombatReady'] is False
  (d/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
  subprocess.run([sys.executable,str(root/'scripts/import-scs.py'),str(d/'source.pdf'),str(d/f'narn-{name}-live.svg'),'--schematic',str(d/f'narn-{name}-v2-schematic.svg'),'--report',str(d/'conversion-report.json')],check=True)
  review=f'Reopened the original Version 2: 2E/SF {h["name"]} page, compared printed points, year, class, movement rows, defence, engine efficiency, signed power, initiative, hangar, hit charts and all eight numbered mounts with the draft. Compared armour circles, system icons and damage rows on the rendered PDF; verified {box_count} ship cells and 16 shuttle cells against actual PDF vector fills. Shuttle ratings are thrust 4, armour 1, defence 10/12, 8 boxes each. Arcs use normalised hex sectors from the original arc glyphs. Original vector-derived artwork retains the original 612 x 792 page and editable text; outlined artwork was rendered against source. Weapon cards use the original printed power, pulse/plasma/Twin Array rules and the existing catalogue. No model required. No live gameplay acceptance asserted.'
  if name=='rothan':review+=' Printed Common Rongoth variant and Power Shortage -2 preserved.'
  (d/'source-review.json').write_text(json.dumps(dict(sourceSha256=digest,sourceReview=review),indent=2)+'\n')
  print(f'{name}: verified {box_count} ship boxes + 16 shuttle boxes; importer bundle prepared')
