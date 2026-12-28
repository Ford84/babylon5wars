import json,collections,sys
from pathlib import Path
base=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
cards={'plasma_forward':(3,-1,1),'twin_nose_port':(4,-2,1),'twin_nose_starboard':(4,-2,1),
       'lightning-1':(5,-1,3),'lightning-4':(5,-1,1),'slicer':(8,-1,3)}
for name in ('vorlon','shadow-cruiser'):
 ledger=json.loads((base/('r6-'+name+'-ledger.json')).read_text())['ledger']
 total=0;bad=[]
 for st in ledger['steps']:
  for e in st['events']:
   if e['type']!='weapons_fired':continue
   for a in e.get('attacks',[]):
    if a['mountId'] not in cards:continue
    b=a['breakdown'];actual=(b['fireControl'],b['rangeStepPenalty'],b['rangeStepHexes'])
    total+=1
    if actual!=cards[a['mountId']]:bad.append((a['id'],actual,cards[a['mountId']]))
 print(name,'reviewed',total,'mismatches',bad)
 if bad:sys.exit(1)
