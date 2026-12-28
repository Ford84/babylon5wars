import json,sys,collections
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
for name in ('ballistic-missile','ballistic-mine'):
 d=json.loads((root/('r6-'+name+'-ledger.json')).read_text())['ledger'];c=collections.Counter();bad=[]
 for st in d['steps']:
  for e in st['events']:
   if e['type']!='ballistic_damage_resolved':continue
   for o in e.get('outcomes',[]):
    for v in o.get('volleys',[]):
     c['volleys']+=1
     expected=20 if name=='ballistic-missile' else 15
     if v['damage']!=expected:bad.append(('volley',o['attackId'],v['damage'],expected))
    for t in o.get('trace',[]):
     if all(type(t.get(k)) is int for k in ('damageIn','effectiveArmour','marked','damageOut')):
      c['trace_steps']+=1
      if max(0,t['damageIn']-t['effectiveArmour'])!=t['marked']+t['damageOut']:bad.append(('trace',o['attackId'],t))
 print(name,dict(c),'issues',bad)
 if bad:sys.exit(1)
