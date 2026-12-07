"""Promote only the original source-reviewed Dag'Kur, using its existing artwork.
Source archive and original 398 printed cells are rechecked by Batch 15 converter.
"""
import hashlib,json,pathlib,shutil,sys
root=pathlib.Path(__file__).resolve().parents[1]
fresh,out=map(pathlib.Path,sys.argv[1:])
pending=root/'ship-imports-pending/narn-dagkur-v1-2e-s9'
def read(p):return json.loads(p.read_text())
def write(p,v):p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
raw=read(pending/'ship.json');original=read(pending/'ship.source.json');generated=read(fresh/'ship.json')
assert raw['verification']['originalSourceSha256']==sha(pending/'ship.source.json')
for k,v in generated.items():assert raw[k]==original[k]==v,(k,'Source record drift')
ammo=read(pending/'ammunition-source.json');assert ammo==read(fresh/'ammunition-source.json')
assert raw['missileMagazines']==ammo['tracks'] and len(ammo['tracks'])==8
assert all(t['capacity']==len(t['rectangles'])==20 for t in ammo['tracks'])
assert len({tuple(b['rect']) for t in ammo['tracks'] for b in t['rectangles']})==160
assert raw['damageDiagram']['totalBoxes']==222 and raw['damageDiagram']['smallCraftBoxes']==16
assert raw['combatPoints']==725 and raw['serviceYear']==2218 and raw['limitedDeploymentPercent']==33
assert sha(fresh/'source.pdf')==raw['source']['sha256']==ammo['sourceSha256']
raw['variantOf']='narn-dagkar-v2-2e-sf'
raw['deployment']='Common'
raw['modelDeferred']=True
raw['sourceMechanics'][0]['description']='Eight independent 20-round Class-S racks; one Basic Missile per two turns, printed 15-hex launch range, 45-hex travel range, +3 missile offensive rating and +3 rack fire control when guided, fixed 20 damage, magazine critical and physical ammunition tracks. Specialist warheads and partial initial loads are not selectable.'
del raw['verification']
out.mkdir(parents=True,exist_ok=False)
write(out/'ship.json',raw);shutil.copyfile(fresh/'source.pdf',out/'source.pdf')
for n in ('narn-dagkur-v1-schematic.svg','narn-dagkur-live.svg'):
 assert sha(pending/n)==sha(fresh/n),(n,'Source artwork differs from staged conversion')
 shutil.copyfile(pending/n,out/n)
write(out/'source-review.json',{'sourceSha256':raw['source']['sha256'],'sourceReview':"Original Dag'Kur Version 1: 2E/S9 p.1 reopened and rendered; 725 CP, 2218, Medium Ship, defence 14 all aspects, initiative +12, printed manoeuvring table, 33% limited deployment and Common Dag'Kar variant, eight 6-box forward Class-S racks and 20 missiles per rack, separate 222 physical boxes and 16 shuttle boxes. Basic Missile 20 Standard damage, range 15, no defensive interception rating, +3/+3/+3 rack fire control, one missile per two turns. Regenerated source geometry and both SVGs match staged assets, and 160 independent ammunition rectangles match source. Compendium PDF pp.102–104 confirms +3 missile guidance, 45 travel, finite ammunition and natural-20 magazine critical. Full basic loadout only. Browser font fidelity, specialist ammunition and optional 3D model remain separate work."})
print('Dagkur source-reviewed bundle prepared')
