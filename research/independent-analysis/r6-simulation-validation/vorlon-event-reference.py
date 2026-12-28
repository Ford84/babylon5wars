"""Adjudicate specific recorded cross-faction values against transcribed sheets."""
import json,sys
data=json.load(open(sys.argv[1]))['ledger']
events=[e for s in data['steps'] for e in s['events']]
loc=next(e for e in events if e['type']=='location_rolled' and e['attackId']=='b1:plasma_forward:1' and e['turn']==1)
damage=next(e for e in events if e['type']=='damage_rolled' and e['attackId']=='b1:plasma_forward:1' and e['turn']==1)
out=next(x for e in events if e['type']=='damage_resolved' and e['turn']==1 for x in e.get('outcomes',[]) if x.get('attackId')=='b1:plasma_forward:1')
assert (loc['chart'],loc['roll'],loc['token'])==('forward',3,'retro_thrust')
assert (damage['raw'],damage['shieldAbsorbed'],damage['damage'])==(47,4,38)
a,b=out['trace']
assert (a['systemId'],a['currentArmour'],a['effectiveArmour'],a['marked'],a['damageOut'])==('retro-thrust',5,5,25,8)
assert (b['systemId'],b['currentArmour'],b['effectiveArmour'],b['marked'],b['damageOut'])==('forward-structure',6,6,2,0)
repairs=[r for e in events if e['type']=='self_repair_committed' and e['turn']==2 for r in e.get('repairs',[]) if r.get('systemId')=='retro-thrust']
assert len(repairs)==1 and repairs[0]['boxes']==6
print('Vorlon source-scoped event and next-turn repair checks passed')
