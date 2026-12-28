import json,math,collections,sys
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
ratings={'centauri-vorchan-v3-2e-sf':(12,14),'earth-hyperion-missile-cruiser-v2-2e-sf':(14,16),
'narn-dagkar-v2-2e-sf':(14,14),'vorlon-light-cruiser-v2-2e-sf':(15,18),
'shadow-cruiser-v2-2e-sf':(16,15)}
all_issues=[]
for name in ('ballistic-missile','ballistic-mine','vorlon','shadow-cruiser'):
 d=json.load(open(root/('r6-'+name+'-ledger.json')))['ledger']; counts=collections.Counter();issues=[]
 for step in d['steps']:
  ships={s['id']:s for s in step['state']['ships']}
  for e in step['events']:
   if e['type']!='weapons_fired':continue
   for a in e.get('attacks',[]):
    if a['targetId'] not in ships or not a.get('from') or not a.get('to'):counts['missing']+=1;continue
    tar=ships[a['targetId']];hull=tar['private_state']['trial']['libraryId']
    if hull not in ratings:counts['missing']+=1;continue
    src=a['from'];t=a['to'];dq=src['q']-t['q'];dr=src['r']-t['r']
    if dq==dr==0:counts['same_hex']+=1;continue
    angle=math.degrees(math.atan2(1.5*dr,math.sqrt(3)*(dq+dr/2)))
    rel=(angle-(-60+tar['facing']*60))%360
    if tar['private_state']['trial'].get('movement',{}).get('state',{}).get('rolled'):rel=(-rel)%360
    fwd,side=ratings[hull]
    boundary=any(abs(rel-x)<1e-7 for x in (30,150,210,330))
    allowed={fwd,side} if boundary else {fwd if rel<30 or rel>330 or 150<rel<210 else side}
    observed=a['breakdown']['baseDefence'];counts['checked']+=1;counts['boundary']+=boundary
    if observed not in allowed:issues.append((e['turn'],a['id'],hull,round(rel,2),observed,sorted(allowed)))
 all_issues.extend(issues)
 print(name,dict(counts),'issues',issues)

if all_issues:sys.exit(1)
