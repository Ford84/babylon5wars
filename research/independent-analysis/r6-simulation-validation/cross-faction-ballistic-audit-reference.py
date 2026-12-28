import json,collections,sys
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
for name in ('ballistic-missile','ballistic-mine'):
 d=json.loads((root/('r6-'+name+'-ledger.json')).read_text())['ledger'];counts=collections.Counter();issues=[]
 for step in d['steps']:
  for e in step['events']:
   if e['type']!='ballistic_attacks_rolled':continue
   assignments=[a for f in step['state'].get('defences',[]) for a in f.get('ballistic',{}).get('assignments',[])]
   gunids=[a.get('gunId') for a in assignments]
   if len(gunids)!=len(set(gunids)):issues.append(('duplicate-gun',e['turn']))
   for attack in e.get('attacks',[]):
    used=[a for a in assignments if a['attackId']==attack['id']]
    expected=sum(a['base'] for a in used)
    actual=attack['breakdown']['interception']
    counts['attacks']+=1
    if used:counts['defended']+=1;counts['guns']+=len(used)
    if actual!=expected or any(a['base']!=-2 for a in used):issues.append((attack['id'],actual,expected))
    b=attack['breakdown'];parts=['baseDefence','fireControl','missileOffensive','offensiveEW','defensiveEW','elintOffensive','elintDefensive','condition','stealth','shield','interception']
    if sum(b.get(k,0) or 0 for k in parts)!=attack['targetNumber']:issues.append(('threshold',attack['id']))
 print(name,dict(counts),'issues',issues)
 if issues:sys.exit(1)
