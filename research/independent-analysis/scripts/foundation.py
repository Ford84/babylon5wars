"""Run with Python 3.11+ and Node 24. No network access required."""
from pathlib import Path
from collections import defaultdict, Counter
import hashlib, json, subprocess, re, tempfile, os

base=Path(__file__).resolve().parents[1]
root=base.parents[1]
data=base/'datasets'
out=base/'baseline-v1'
out.mkdir(exist_ok=True)
def read(p): return json.loads(p.read_bytes())
def emit(name,rows):
    (out/(name+'.jsonl')).write_text(''.join(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n' for x in rows))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def run(*args): return subprocess.check_output(args,cwd=root,text=True)
with tempfile.TemporaryDirectory() as t:
    run('node',base/'scripts/extract-hulls.mjs',t)
    for name in ['resolved','source','activation-projected','catalogue','index']:
        p='hulls-'+name+'.json'
        assert digest(Path(t)/p)==digest(data/p),p
old=read(data/'scs-source-identity-register.json')
files={x['id']:x for x in old['files']}
for n in range(1,6):
    for x in read(data/f'scs-raiders-civilians-checksums-batch{n}.json')['rows']:
        assert x['id'] not in files
        files[x['id']]=x
folders={}
for p in sorted(data.glob('scs-drive-*-inventory.json')):
    a=read(p)
    for f in a if isinstance(a,list) else a['folders']:
        assert not f.get('next')
        folders[f['id']]=(p.stem[10:-10],f)
inventory={}
def descend(i,path):
    group,f=folders[i]
    for x in f['files']:
        if 'folder' in x.get('mime',x.get('mime_type','')):
            descend(x['id'],path+[x['title']])
        else:
            assert x['id'] not in inventory
            inventory[x['id']]=(group,path,i,x)
for f in read(data/'scs-drive-root-inventory.json'): descend(f['id'],[])
assert set(inventory)==set(files) and len(files)==603
byhash=defaultdict(list)
bytitle=defaultdict(set)
for i,x in sorted(files.items()):
    group,path,parent,y=inventory[i]
    assert re.fullmatch('[0-9a-f]{64}',x['sha256']) and x['title']==y['title'],i
    byhash[x['sha256']].append(i)
    bytitle[x['title'].casefold()].add(x['sha256'])
legacy=defaultdict(list)
for k,v in old.items():
    if k.endswith('Exceptions'):
        for e in v:
            if isinstance(e,dict) and 'id'in e: legacy[e['id']].append(e.get('status'))
hulls=read(data/'hulls-resolved.json')
fighters,draft=json.loads(run('node','--input-type=module','-e',"""
import {FIGHTER_CATALOG} from './shared/fighter-catalog.mjs';
import {buildTavorDraft} from './shared/mass-driver-tavor-source.mjs';
console.log(JSON.stringify([FIGHTER_CATALOG,buildTavorDraft()]))
"""))
profiles={x['id']:x for x in hulls+fighters}
assert len(profiles)==308
registered=set(profiles)
paths=defaultdict(list)
alternates=defaultdict(set)
for p in sorted(root.glob('*-imports*/*/*.json')):
    if p.name not in ('ship.json','ship-draft.json','fighter.json') or not p.parts[-3].startswith(('ship-','fighter-')): continue
    x=read(p)
    i=x['id']
    paths[i].append(str(p.relative_to(root)))
    profiles.setdefault(i,x)
    if x.get('source',{}).get('sha256'): alternates[i].add(x['source']['sha256'])
profiles[draft['id']]=draft
paths[draft['id']].append('shared/mass-driver-tavor-source.mjs')
prior={x['id']:x for x in old['rows']}
assert set(prior)=={x['id'] for x in hulls}
links=defaultdict(list)
candidates=defaultdict(list)
index=[]
for i,x in sorted(profiles.items()):
    s=x.get('source',{})
    sha=prior.get(i,{}).get('expected') or s.get('sha256') or x.get('scs',{}).get('source',{}).get('sha256')
    matches=byhash.get(sha,[])
    assert set(prior.get(i,{}).get('matches',[]))<=set(matches)
    for j in matches: links[j].append(i)
    possible=[]
    if not matches:
        for j,y in files.items():
            if i.split('-')[1] in y['title'].lower().split() and i.split('-')[0] in y['title'].lower():
                candidates[j].append(i)
                possible.append(j)
    index.append(dict(id=i,name=x['name'],state='catalogue' if i in registered else 'excluded',records=paths[i],
                      revision=s.get('revision'),page=s.get('page'),publication=s.get('publication'),authorityClaim=s.get('classification'),
                      digest=sha,otherRecordHashes=sorted(alternates[i]-{sha}),matches=matches,titleOnly=sorted(possible)))
emit('configurations',index)
sources=[]
for i,x in sorted(files.items()):
    group,path,parent,y=inventory[i]
    sha=x['sha256']
    mime=y.get('mime',y.get('mime_type'))
    sources.append(dict(id=i,group=group,folder=path,parent=parent,title=x['title'],mime=mime,sha256=sha,
                        configurations=links[i],possible=candidates[i],previous=legacy[i],
                        identical=[j for j in byhash[sha] if j!=i],differentBytesSameTitle=len(bytitle[x['title'].casefold()])>1,
                        disposition='linked' if links[i] else 'candidate' if candidates[i] else 'unassigned PDF' if mime=='application/pdf' else 'ancillary'))
emit('sources',sources)
print(len(profiles),len(byhash),Counter(x['disposition'] for x in sources))
print('unlinked',[(x['id'],x['titleOnly']) for x in index if not x['matches']])
print('other hashes',[x['id'] for x in index if x['otherRecordHashes']])

# The two analytical exports contain only identity, strata and diagnostic field
# paths. Never copy free text or raw profile objects into them.
source={x['id']:x for x in read(data/'hulls-source.json')}
flight={x['id'] for x in fighters}
historical=[]
lanes=defaultdict(list)
def absent(x,k):
    return x.get(k) in (None,'',[],{})
def check(x,fields,prefix=''):
    return [prefix+k for k in fields.split() if absent(x,k)]
def population(x):
    i,c=x['id'],x['class']
    if i in flight: return 'fighter-flight'
    if c=='osat': return 'orbital-satellite'
    if c=='enormous':
        if 'garut' in i: return 'enormous-survey'
        if 'planet-killer' in i: return 'planet-killer'
        if 'regeneration' in i: return 'regeneration-outpost'
        return 'base'
    if c in ('lcv','light_combat'): return 'light-craft'
    return {'medium':'medium','heavy_combat':'heavy-combat','capital':'capital'}[c]
for i,x in sorted(profiles.items()):
    s=x.get('source',{})
    historical.append(dict(id=i,repository=x.get('combatPoints'),flightTotal=x.get('fullFlightCombatPoints'),
        recordedPrinted=s.get('printedPointValue'),imported=source.get(i,{}).get('combatPoints'),
        repositoryKeyPresent='combatPoints' in x))
    pop=population(x)
    flags=[]
    gaps=check(x,'initiativeBonus defence rammingFactor')
    if i in flight:
        gaps+=check(x,'fighterCount structureBoxes jinkingLimit freeThrust offensiveBonus armour turnCostDivisor turnDelay accelerationCost decelerationCost pivotCost rollCost flightLevelCombat')
        if not x.get('weapon') and not x.get('weapons'): gaps.append('weapon(s)')
        flags.append('carrier compatibility and flight attrition separate')
    else:
        gaps+=check(x,'sensorStrength extraPower hitCharts hangar weapons weaponMounts')
        if pop in ('base','orbital-satellite','regeneration-outpost'):
            flags.append('stationary movement fields withheld')
        else:
            gaps+=check(x,'engineEfficiency turnCost turnDelay accelerationCost pivotCost rollCost')
        systems=x.get('scs',{}).get('systems',[])
        if not systems: gaps.append('scs.systems')
        for group,items,keys in [('systems',systems,'kind section armour damageBoxes'),
                ('weaponMounts',x.get('weaponMounts',[]),'weaponId section arc'),
                ('weapons',x.get('weapons',[]),'id modes powerRequired damage fireControl intercept rateOfFire rangePenalty')]:
            problems=defaultdict(list)
            for j,m in enumerate(items):
                for k in check(m,keys): problems[k].append(j)
                if group=='weaponMounts' and (m.get('arc') or {}).get('verified') is not True:
                    problems['arc.review'].append(j)
            for k,v in problems.items(): gaps.append(group+'.'+k+'@'+','.join(map(str,v)))
        if any(y['kind']=='hangar' for y in systems): flags.append('embarked assets separate')
        if sum(y['kind']=='reactor' for y in systems)>1: flags.append('multiple reactors')
        if i.startswith(('shadow-','vorlon-','minbari-','confederation-','federation-')):
            flags.append('faction mechanics review')
        if i in source:
            changed=[k for k in 'sensorStrength extraPower defence initiativeBonus engineEfficiency turnCost turnDelay accelerationCost pivotCost rollCost hangar weapons weaponMounts hitCharts'.split() if source[i].get(k)!=x.get(k)]
            if changed: flags.append('import differs: '+','.join(changed))
        else: flags.append('outside imported definitions')
    lane='excluded' if i not in registered else 'fighters' if i in flight else 'hulls'
    lanes[lane].append(dict(id=i,population=pop,ruleset=x.get('faction'),size=x['class'],gaps=gaps,review=flags))
for lane,rows in lanes.items():
    assert not re.search('combatpoints|pointvalue|\\bcp\\b',json.dumps(rows),re.I)
    emit(lane,rows)
    print(lane,len(rows),Counter(r['population'] for r in rows),sum(bool(r['gaps']) for r in rows))
assert {r['id'] for r in lanes['fighters']}.isdisjoint(r['id'] for r in lanes['hulls'])
emit('historical',historical)
