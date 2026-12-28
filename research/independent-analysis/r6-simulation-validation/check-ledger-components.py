import json,sys,collections
for path in sys.argv[1:]:
 data=json.load(open(path))['ledger']
 counts=collections.Counter(); issues=[]
 for step in data['steps']:
  for e in step['events']:
   if e['type']=='power_committed':
    a=e['allocation']; counts['power']+=1
    if not a['reactorShutdown'] and a['availablePower']-a['thrustPower']-a['ewPower']!=a['unusedPower']:
     issues.append(('power',e['shipId'],e['turn']))
   if e['type']=='weapons_fired':
    for a in e.get('attacks',[]):
     b=a['breakdown']
     ks=['baseDefence','defensiveEW','offensiveEW','fireControl','rangePenalty','stealthModifier','fighterJinking','elintDefensive','elintOffensive','disruptedEW','extra','modeModifier']
     counts['threshold_components']+=1
     if sum(b.get(k,0) or 0 for k in ks)!=b['total']: issues.append(('threshold',a['id']))
   if e['type']=='critical_checks':
    for c in e.get('results',[]):
     counts['critical_arithmetic']+=1
     if c.get('roll',0)+c.get('modifier',0)!=c.get('total'): issues.append(('critical',c))
 print(data['scenario'],dict(counts),'issues',len(issues))
 for v in issues[:10]:print(v)
