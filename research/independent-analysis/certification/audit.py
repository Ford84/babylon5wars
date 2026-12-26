"""Offline gate. Run from certification/ with assertions enabled."""
import json,hashlib,re
from pathlib import Path
from collections import Counter,defaultdict
from labels import equivalent,normal
base=Path('../baseline-v1')
def index(name,local=False):
    data=list(map(json.loads,((Path('.') if local else base)/(name+'.jsonl')).read_text().splitlines()))
    result={x['id']:x for x in data}
    assert len(result)==len(data)
    return result
sources=index('sources');ledger=index('census',True)
assert sources.keys()==ledger.keys() and len(ledger)==603
assert len(set(s['sha256'] for s in sources.values()))==602
hulls=index('hulls');flights=index('fighters');excluded=index('excluded')
known=set(hulls)|set(flights)
assert len(hulls)==283 and len(flights)==25 and len(known)==308
assert len(excluded)==6 and not known.intersection(excluded)
assert known|set(excluded)==index('decisions').keys()==index('historical').keys()
H={v['id']:v for v in json.load(open('../datasets/hulls-resolved.json'))}
combat=index('combat',True);armour=index('armour',True);flags=index('differences',True)
assert combat.keys()==armour.keys()==H.keys()==hulls.keys()
assert set(flags)<=known
for x in [*hulls.values(),*flights.values()]:
    assert set(x)<=set('id gaps population review ruleset size'.split())
groups=defaultdict(Counter)
for j,r in ledger.items():
    assert re.fullmatch('[0-9a-f]{64}',sources[j]['sha256'])
    assert set(r['ids'])<=known|set(excluded)
    action=r['action']
    if action=='catalogue evidence':assert known.intersection(r['ids'])
    elif action=='noncatalogue candidate':assert set(excluded).intersection(r['ids']) and not known.intersection(r['ids'])
    else:assert not r['ids']
    groups[sources[j]['group']][action]+=1
assert set(index('unassigned'))=={j for j,r in ledger.items() if not r['ids']}
counts=Counter();target_counts=Counter();target_rows=[];release=[]
for i,h in H.items():
    mount={m['id']:m for m in h['weaponMounts']}
    assert set(mount)==combat[i]['arc'].keys()
    assert set(armour[i]['systems'])=={s['id'] for s in h['scs']['systems']}
    assert combat[i]['charts'].keys()==h['hitCharts'].keys()
    for s in h['scs']['systems']:
        v=armour[i]['systems'][s['id']][1]
        counts['missing' if v is None else 'equal' if v==s['armour'] else 'different']+=1
    for k,(a,w,e) in combat[i]['arc'].items():
        counts['arc difference' if e>10 else 'arc consistent']+=1
    for k,(status,obs) in combat[i]['charts'].items():
        counts[status]+=1
        w=h['hitCharts'][k]
        assert [j for a,b,*_ in w for j in range(a,b+1)]==list(range(1,21))
        if status!='targets':continue
        for (a,b,z),(x,y,q,*_) in zip(obs,w,strict=True):
            assert (a,b)==(x,y)
            if equivalent(z,q,k):continue
            t=normal(z);v=normal(q)
            local=sorted({m['weaponId'] for m in mount.values() if m['section']==k})
            kind='qualified or alternate label'
            if t in ('interceptor','pulsecannon','plasmacannon','missilerack','particlebeam'):
                kind='family only'
                if q.replace('_','-') in local:kind='family with local subtype'
            if t=='lightpulsecannon' and v=='lightparticlebeam':kind='early configuration substitution'
            if i.startswith('confederation-'):kind='custom revision'
            target_counts[kind]+=1
            target_rows.append([i,k,a,b,z,q,kind,local])
    release.append(dict(id=i,population=hulls[i]['population'],differences=len(flags.get(i,{}).get('flags',{})),scope='inventory only'))
for i,r in flights.items():release.append(dict(id=i,population=r['population'],scope='flight inventory only'))
for i,r in excluded.items():release.append(dict(id=i,population=r['population'],scope='excluded'))
assert len(release)==314
for name,items in [('scope',release),('targets',target_rows)]:
    Path(name+'.jsonl').write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in items))
print(counts,target_counts,len(flags))
for g,c in sorted(groups.items()):print(g,*[c[k] for k in ('catalogue evidence','noncatalogue candidate','no registered identity established','context only')])
