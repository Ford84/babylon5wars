"""Reclassify the existing T'Laca printed cargo shuttle track as a cargo craft.
No changes to its source hull geometry or weapon cards."""
import hashlib,json,pathlib,shutil,sys
root=pathlib.Path(__file__).resolve().parents[1]
fresh,out=map(pathlib.Path,sys.argv[1:])
pending=root/'ship-imports-pending/narn-privateer-tlaca-v1-2e-rp2'
def read(p):return json.loads(p.read_text())
def write(p,v):p.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
raw=read(pending/'ship.json');original=read(pending/'ship.source.json');generated=read(fresh/'ship.json')
assert raw['verification']['originalSourceSha256']==sha(pending/'ship.source.json')
for k,v in generated.items():assert raw[k]==original[k]==v,(k,'Source record drift')
assert sha(fresh/'source.pdf')==raw['source']['sha256']
assert raw['combatPoints']==300 and raw['servicePeriod']['start']==2244 and raw['damageDiagram']['totalBoxes']==151
assert raw['shuttles']==1 and raw['hangar']['fighters']==12
track,=raw.pop('smallCraftDamageTracks')['ordinaryShuttles'];assert len(track)==8
raw['scs']['cargoFlyerTracks']=[dict(id='cargo_shuttle_1',boxes=8,damageBoxes=track)]
raw['damageDiagram']['cargoFlyerBoxes']=raw['damageDiagram'].pop('smallCraftBoxes')
raw['shuttles']=0
h=raw['hangar'];h.update(shuttles=0,cargoFlyers=1,cargoFlyerProfile='narn-cargo-shuttle',cargoFlyerDamageBoxes=8)
for k in ('shuttleThrust','shuttleArmour','shuttleDefence','shuttleDamageBoxes'):del h[k]
forward,aft=h['bays'];assert forward['systemId']=='hangar' and forward['capacity']==forward['launchRate']==1
assert aft['systemId']=='hangar_pod' and aft['capacity']==12 and aft['launchRate']==6
forward.update(shuttles=0,cargoFlyers=1)
raw['specialNotes'][1]='Primary hangar: 1 dedicated unarmed cargo shuttle, thrust 4, armour 1, defence 10/12. Pod hangar: 12 Medium Fighters. Independent capacities and launch rates.'
raw['sourceMechanics'][0]['description']='Dedicated one-slot forward cargo shuttle bay and separate aft twelve-medium-fighter pod; independent capacity, loss, launch, recovery and servicing. No cargo hold printed. Uses shared cargo and independent-bay engines.'
raw['modelDeferred']=True
del raw['verification']
out.mkdir(parents=True,exist_ok=False)
write(out/'ship.json',raw);shutil.copyfile(fresh/'source.pdf',out/'source.pdf')
for n in ('narn-privateer-tlaca-v1-schematic.svg','narn-privateer-tlaca-live.svg'):
 assert sha(pending/n)==sha(fresh/n),(n,'Regenerated artwork differs')
 shutil.copyfile(pending/n,out/n)
write(out/'source-review.json',{'sourceSha256':raw['source']['sha256'],'sourceReview':"Original Raiders II Privateer T'Laca Version 1 2E/RP2 p.1 reopened and rendered. Printed 300 CP pulse refit from 2244, original service 2226, 280 CP earlier light particle version not activated; Medium, defence 12/15, initiative -4, acceleration 3, engine 3/1, pivot 3+3 and roll 2+2. Four installed weapon mounts, 151 hull boxes and eight cargo craft boxes, printed hit charts and both independent hangars match reproduced source. Primary bay capacity/rate 1, aft pod capacity 12/rate 6; one unarmed Cargo Shuttle, thrust 4, armour 1, defence 10/12. All original rectangles retained, cargo track retyped rather than duplicated. No invented cargo hold, model, or earlier refit. Both staged SVGs match regenerated artwork."})
print('T’Laca source-reviewed mixed hangar bundle prepared')
