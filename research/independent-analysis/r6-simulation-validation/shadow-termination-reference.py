"""Verify when the guided Shadow slicer stops recording raking segments."""
import json,sys
ledger=json.load(open(sys.argv[1]))['ledger']
segments=[]
for step in ledger['steps']:
 for e in step['events']:
  if e['type']=='raking_damage_assigned' and e.get('attackId')=='r1:slicer:1:slicer:1':
   segments.append((e,step['state']['resolution']['states']['b1']['shipDestroyed']))
assert [e['index'] for e,_ in segments]==list(range(1,8))
assert all(e['total']==9 and e['damage']==15 for e,_ in segments)
assert [flag for _,flag in segments]==[False]*6+[True]
tail=segments[-1][0]['trace'][-1]
assert tail['systemId']=='primary_structure' and tail['destroyed']
print('Seven of nine segments recorded; target destroyed on segment seven.')
