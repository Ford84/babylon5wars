"""Prepare the eight Narn LCVs from their previously staged source records.
Inputs: the exact official archive, fresh converter bundles from batches 11/12,
and an empty output folder. No registry writes or activation here.
"""
import hashlib, json, pathlib, shutil, sys
root=pathlib.Path(__file__).resolve().parents[1]
civil,private,out=map(pathlib.Path,sys.argv[1:])
order=[
 ('narn-dsharda-v1-2e-rp2',60,63,2,4,1,1),
 ('narn-dsharda-pulse-v1-2e-rp2',80,67,2,4,1,1),
 ('narn-dtarn-plasma-v4-2e-v4',175,80,5,8,2,1),
 ('narn-dtarn-escort-v4-2e-v4',200,85,5,8,2,1),
 ('narn-dtarn-pulse-v4-2e-v4',225,81,5,8,2,1),
 ('narn-dtarn-attack-v4-2e-v4',225,85,5,8,2,1),
 ('narn-privateer-lshon-v1-2e-rp2',120,58,3,4,1,1),
 ('narn-privateer-lshon-pulse-v1-2e-rp2',150,63,3,4,1,1)]
def read(p):return json.loads(p.read_text())
def write(p,data):p.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
fresh={read(p)['id']:p.parent for parent in (civil,private) for p in parent.glob('*/ship.json')}
out.mkdir(parents=True,exist_ok=False)
for i,(id,cp,boxes,ew,thrust,pivot,roll) in enumerate(order):
 pending=root/'ship-imports-pending'/id
 original=read(pending/'ship.source.json');raw=read(pending/'ship.json')
 generated=read(fresh[id]/'ship.json')
 # Preserve exact original geometry and numeric data, even if conversion has evolved.
 for k in ('source','combatPoints','serviceYear','rammingFactor','initiativeBonus','extraPower','engineEfficiency','sensorStrength','accelerationCost','pivotCost','rollCost','turnCost','turnDelay','defence','weapons','weaponMounts','scs','damageDiagram','hitCharts','hitLocationOverrides'):
  assert raw[k]==original[k]==generated[k],(id,k,'Source data changed')
 assert raw['combatPoints']==cp and raw['damageDiagram']['totalBoxes']==boxes
 assert raw['sensorStrength']==ew
 assert next(s for s in raw['scs']['systems'] if s['kind']=='drive')['iconValue']==thrust
 assert raw['pivotCost'][0]==pivot and raw['rollCost'][0]==roll
 assert raw['verification']['originalSourceSha256']==sha(pending/'ship.source.json')
 assert sha(fresh[id]/'source.pdf')==raw['source']['sha256']
 primary=raw['hitCharts']['primary'];overrides=raw['hitLocationOverrides']['primary']
 assert all(c==primary for c in raw['hitCharts'].values())
 assert all(c==overrides for c in raw['hitLocationOverrides'].values())
 raw['hitCharts']={'primary':primary};raw['hitLocationOverrides']={'primary':overrides}
 raw['agile']=True
 raw['modelDeferred']=True
 raw['specialNotes']=[n for n in raw.get('specialNotes',[]) if 'disabled pending' not in n and 'until general LCV' not in n]
 raw['specialNotes'].append('Single all-aspect hit chart; LCV agility under the 2E Compendium. No separate engine, thruster, sensor or C&C tracks. Printed initiative and manoeuvring costs retained.')
 if id.startswith('narn-dtarn-') and id!='narn-dtarn-plasma-v4-2e-v4':
  # The shared four-configuration SCS identifies Attack as Rare. Use the
  # earliest printed configuration as a catalogue family anchor, not a claim
  # that it was published as the historical base model.
  raw['variantOf']='narn-dtarn-plasma-v4-2e-v4'
 assert raw['selectable'] is False and raw['automaticCombatReady'] is False
 del raw['verification']
 d=out/f'{i:02d}-{id}';d.mkdir()
 write(d/'ship.json',raw);shutil.copyfile(fresh[id]/'source.pdf',d/'source.pdf')
 schematic=pathlib.Path(raw['scsImage']).name
 live=schematic.rsplit('-v',1)[0]+'-live.svg'
 # Use the actual canonical converter output from the original PDF. Check
 # against the already staged assets; do not silently replace changed art.
 for name in (schematic,live):
  assert sha(pending/name)==sha(fresh[id]/name),(id,name,'Regenerated artwork differs from staged asset')
  shutil.copyfile(pending/name,d/name)
 write(d/'source-review.json',{'sourceSha256':raw['source']['sha256'],
 'sourceReview':f'Original {raw["source"]["revision"]} p.1 reopened and rendered; reviewed printed {cp} CP, service {raw["serviceYear"]}, initiative {raw["initiativeBonus"]:+}, {ew} Control EW, {thrust} Drive thrust, manoeuvre notation and all physical tracks. The {boxes} damage rectangles, armour, arcs, card installations and chart were compared against the original staged record and freshly reproduced source conversion. Both SVG files reproduced byte-for-byte. Single chart normalization and agility use Compendium PDF pp.112–113; D’Tarn Attack Rare grouped with its three printed configurations, with Plasma used only as family anchor. No invented engine, command, sensor or model. Called-shot UI and actual browser fonts remain global verification debt.'})
 print(id,cp,boxes,'reviewed source bundle prepared')
