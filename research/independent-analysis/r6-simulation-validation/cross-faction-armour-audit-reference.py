import json,collections,sys
from pathlib import Path
d=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
expected={
 'centauri-vorchan-v3-2e-sf':{'forward_structure':5,'forward_port_thrust':5,'forward_starboard_thrust':5,'reactor':7,'primary_structure':6,'aft_structure':4,'aft_port_thrust':4,'aft_starboard_thrust':4,'hangar':6,'twin_nose_port':3,'twin_nose_starboard':3,'plasma_forward':4,'port_thrust':5,'starboard_thrust':5,'engine':7},
 'narn-dagkar-v2-2e-sf':{'primary_structure':4,'w_01':4,'w_07':4,'retro_thrust_port':4},
 'vorlon-light-cruiser-v2-2e-sf':{'forward-structure':6,'retro-thrust':5,'lightning-1':5},
 'shadow-cruiser-v2-2e-sf':{'primary_structure':6,'diffuser_starboard':5,'hangar':5}}
for n in ('ballistic-missile','ballistic-mine','vorlon','shadow-cruiser'):
 ledger=json.load(open(d/('r6-'+n+'-ledger.json')))['ledger'];ships={s['id']:s['private_state']['trial']['libraryId'] for s in ledger['initial']['ships']}
 c=collections.Counter();issues=[]
 for st in ledger['steps']:
  for e in st['events']:
   if e['type'] not in ('damage_resolved','ballistic_damage_resolved','energy_mine_damage_resolved'):continue
   for o in e.get('outcomes',[e]):
    for t in o.get('trace',[]):
     target=t.get('targetId',o.get('targetId'));system=t.get('systemId')
     if not system:c['location_only']+=1;continue
     hull=ships.get(target);exp=expected.get(hull,{}).get(system)
     if exp is None or not isinstance(t.get('currentArmour'),int):c['unreviewed']+=1;continue
     c['checked']+=1
     if t['currentArmour']!=exp:issues.append((e['turn'],target,system,t['currentArmour'],exp))
 print(n,dict(c),'issues',issues)
 if issues:sys.exit(1)
