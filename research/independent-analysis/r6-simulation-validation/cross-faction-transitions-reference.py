import json,collections
import os,sys
sections={'plasma_forward':{'section':'forward','boxes':10},
          'twin_nose_starboard':{'section':'forward','boxes':6},
          'forward_port_thrust':{'section':'forward','boxes':10},
          'forward_starboard_thrust':{'section':'forward','boxes':10}}
directory=sys.argv[1] if len(sys.argv)>1 else '/tmp'
total_unknown=0
for n in ['ballistic-missile','ballistic-mine','vorlon','shadow-cruiser']:
 d=json.load(open(os.path.join(directory,'r6-'+n+'-ledger.json')))['ledger']
 def snap(s):
  return {sh['id']:{k:v.get('marked',0) for k,v in sh['private_state']['trial']['condition']['damage']['tracks'].items()} for sh in s['ships']}
 prev=snap(d['initial']); prev_state=d['initial']; counts=collections.Counter(); unknown=[]
 for st in d['steps']:
  cur=snap(st['state']);delta={}
  for ship in cur:
   for key,value in cur[ship].items():
    change=value-prev.get(ship,{}).get(key,0)
    if change:delta[(ship,key)]=change
  if not delta:prev=cur;prev_state=st['state'];continue
  traces=collections.Counter();repairs=collections.Counter();kinds=[]
  for e in st['events']:
   typ=e['type'];kinds.append(typ)
   if typ in ('damage_resolved','ballistic_damage_resolved','energy_mine_damage_resolved'):
    for o in e.get('outcomes',[e]):
     default=o.get('targetId')
     for tr in o.get('trace',[]):
      target=tr.get('targetId',default);val=tr.get('marked')
      if target and isinstance(val,int):traces[(target,tr['systemId'])]+=val
   if typ=='self_repair_committed':
    for r in e.get('repairs',[]):repairs[(e['shipId'],r['systemId'])]+=r['boxes']
  for key,value in delta.items():
   expected=traces[key]-repairs[key];counts['changes']+=1
   if expected==value:counts['matched']+=1
   else:
    ship,system=key
    before=next(x for x in prev_state['ships'] if x['id']==ship)
    after=next(x for x in st['state']['ships'] if x['id']==ship)
    was=before['private_state']['trial']['condition']['damage'].get('sectionsLost') or []
    now=after['private_state']['trial']['condition']['damage'].get('sectionsLost') or []
    meta=sections.get(system,{})
    if ('forward' in now and 'forward' not in was and meta.get('section')=='forward'
        and after['private_state']['trial']['libraryId']=='centauri-vorchan-v3-2e-sf'
        and cur[ship][system]==meta.get('boxes') and value>=expected):
     counts['section_loss']+=1
    else:unknown.append((st['turn'],st['phase'],key,value,expected,kinds))
  prev=cur;prev_state=st['state']
 total_unknown+=len(unknown)
 print(n,dict(counts),'unmatched',len(unknown))
 for x in unknown[:12]:print(' ',x)

if total_unknown:sys.exit(1)
