import json,collections,sys
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
d=json.loads((root/'r6-ballistic-mine-ledger.json').read_text())['ledger']
mine={};counts=collections.Counter();issues=[]
for st in d['steps']:
 positions={s['id']:(s['q'],s['r']) for s in st['state']['ships']}
 for e in st['events']:
  if e['type']=='energy_mine_roll':
   m=e['mine'];impact=m.get('impact')
   if not impact:continue
   mine[m['id']]=m;kind=impact['kind'];counts[kind]+=1
   if kind=='hit' and not (m['hitRoll']<=15 and impact['hex']==m['target']):issues.append(('hit',m['id']))
   if kind=='fizzle' and not (m['hitRoll']>15 and m['scatterRoll']>=7):issues.append(('fizzle',m['id']))
   if kind=='scatter':
    o=m['origin'];t=m['target'];dq=t['q']-o['q'];dr=t['r']-o['r'];dist=max(abs(dq),abs(dr),abs(dq+dr))
    if not (m['hitRoll']>15 and 1<=m['scatterRoll']<=6 and 1<=impact['distance']<=min(5,dist)):
     issues.append(('scatter',m['id']))
  if e['type']=='energy_mine_damage_resolved':
   m=mine.get(e['mineId'])
   if not m:issues.append(('missing-mine',e['mineId']));continue
   impact=m['impact']['hex']
   for x in e.get('recipients',[]):
    if x['targetId'] not in positions:counts['nonship']+=1;continue
    q,r=positions[x['targetId']];dq=q-impact['q'];dr=r-impact['r'];dist=max(abs(dq),abs(dr),abs(dq+dr))
    expected=30 if dist==0 else 10 if dist==1 else 0
    counts['ship_recipients']+=1
    if x['damage']!=expected:issues.append(('damage',x['targetId'],x['damage'],expected))
print(dict(counts),'issues',issues)
if issues:sys.exit(1)
