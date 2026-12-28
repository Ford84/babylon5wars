"""Validate two source-adjudicated cross-faction event examples."""
import gzip,json,sys

def events(path):
    opener=gzip.open if path.endswith('.gz') else open
    with opener(path,'rt',encoding='utf8') as f:d=json.load(f)['ledger']
    return [e for s in d['steps'] for e in s['events']]

mine=events(sys.argv[1])
roll=next(e for e in mine if e['type']=='energy_mine_roll' and e['mine']['mountId']=='w_01' and e['turn']==1)
resolved=next(e for e in mine if e['type']=='energy_mine_damage_resolved' and e['mineId']==roll['mine']['id'])
assert roll['mine']['hitRoll']==12 and roll['mine']['impact']['kind']=='hit'
assert resolved['recipients'][0]['damage']==10
trace=resolved['trace'][0]
assert (trace['chart'],trace['roll'],trace['token'])==('aft',2,'main_thrust')
assert (trace['damageIn'],trace['effectiveArmour'],trace['marked'],trace['damageOut'])==(10,4,6,0)

shadow=events(sys.argv[2])
damage=next(e for e in shadow if e['type']=='damage_rolled' and e['attackId']=='r1:slicer:1:slicer:1')
assert damage['formula']['count']==16 and damage['formula']['bonus']==36
assert damage['raw']==sum(damage['dice'])+36==135 and damage['raking']==15
segments=[e for e in shadow if e['type']=='raking_damage_assigned' and e['attackId']=='r1:slicer:1:slicer:1']
assert [e['index'] for e in segments]==list(range(1,8))
assert all(e['damage']==15 and all(t['effectiveArmour']==0 for t in e['trace']) for e in segments)
print('Mine and slicer recorded source-field checks passed. Two logged raking segments remain unresolved.')
