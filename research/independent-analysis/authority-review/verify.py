"""Offline verification. Pass the private original directories, including the PR 433 SCS module."""
import csv, hashlib, json, re, subprocess, sys, zipfile
from pathlib import Path
from collections import Counter,defaultdict
import fitz

here=Path(__file__).resolve().parent
base=here.parent
dirs=list(map(Path,sys.argv[1:]))
def original(*names):
    return next(d/n for n in names for d in dirs if (d/n).is_file())
def sha(raw):return hashlib.sha256(raw).hexdigest()
def load(name):return json.loads((base/name).read_bytes())
def records(name):
    return {x['id']:x for x in map(json.loads,(base/'baseline-v1'/name).read_text().splitlines())}
hulls={x['id']:x for x in load('datasets/hulls-resolved.json')}
sources=records('sources.jsonl')
decisions=records('decisions.jsonl')
queue={x['id']:x for x in load('vector-review/summary.json') if x['schematic']}
affected=defaultdict(set)
with (base/'vector-review/cells.csv').open() as stream:
    for row in csv.DictReader(stream):
        if row['evidence']=='schematic only':affected[row['configuration']].add(row['system'])
assert len(queue)==23 and set(affected)==set(queue)
def profiles(i):
    return {s['id']:s for s in hulls[i]['scs']['systems']}
def get(stem):
    ids=[i for i in queue if stem in i]
    assert len(ids)==1,stem
    return ids[0]
def readpage(i):
    j,=decisions[i]['source']
    f=sources[j]
    digest=f['sha256']
    p=original(j,digest,digest+'.pdf')
    assert sha(p.read_bytes())==digest
    with fitz.open(p) as doc:
        t=doc[0].get_text()
    assert hulls[i]['source']['revision'] in t
    return f,t
# Manual page-one panel readings. Each group gives weapon, armour, mount numbers.
# B = light particle beam, A = assault laser. Narn track sizes are adaptations.
panels=[
 ('astur-v2',1985,440,'B3:6789'),('astur-v2',2005,455,'B3:456789'),
 ('asturias',2005,510,'B3:123'),('asturias',2012,530,'B3:123456789'),
 ('balciron',1985,425,'B2:4589'),('balciron',2005,450,'B2:456789'),
 ('capit',1970,210,'B2:123'),('equata',2008,445,'A4:1'),
 ('falenna',1975,425,'B2:6789'),('garut',2006,800,'A4:1 A3:23 B3:11'),
 ('kendari',1966,540,'B2:456789'),('navask',2002,400,'B2:7,8,9,10'),
 ('strela',2003,440,'B2:6789'),('strela',2008,470,'A4:12 A3:3 B2:456789'),
 ('ventrus',2007,560,'A4:34'),('lkarus',2231,430,'B2:5678'),
 ('tlaca-',2226,280,'B2:34'),('tlacran',2217,110,'B2:12'),('tlos',2223,240,'B2:1234')]
report=[]
for stem,year,points,groups in panels:
    i,=[i for i in queue if stem in i and (i.endswith('-'+str(year)) or stem=='capit' or i.startswith('narn'))]
    h=hulls[i]
    f,t=readpage(i)
    code=h['source']['revision'].split('/')[-1]
    price_pattern=(rf'{points} points' if code=='RP2' else 'Point Value: 175/210' if stem=='capit' else rf'Point Value:\s*{points}\b')
    assert re.search(price_pattern,t) and h['combatPoints']==points
    assert (h.get('servicePeriod') or {}).get('start',h['serviceYear'])==year
    if code=='RP2':
        assert f'{year}-2243' in t and h['servicePeriod']['end']==2243
        assert 'light particle' in t.lower() and 'light-pulse-cannon' not in [m['weaponId'] for m in h['weaponMounts']]
    else:
        assert 'Replace' in t
    if code=='V6':assert 'Historical Repair Team' in t
    s=profiles(i)
    covered=set()
    for group in groups.split():
        kind,nums=group.split(':')
        weapon,boxes={'B':('light-particle-beam',2),'A':('assault-laser',6)}[kind[0]]
        for n in ([nums] if nums=='11' else nums.split(',') if ',' in nums else nums):
            m,=[m for m in h['weaponMounts'] if m['mountNumber']==int(n)]
            k=m['id']
            assert m['weaponId']==weapon and s[k]['armour']==int(kind[1]) and len(s[k]['damageBoxes'])==boxes
            covered.add(k)
            if code=='RP2':
                prev=hulls[h['historicalRefitOf']]
                assert any(w['mountNumber']==int(n) and w['weaponId']=='light-pulse-cannon' for w in prev['weaponMounts'])
    if stem=='capit':
        jump=s['jump_primary_centre']
        assert jump['armour']==4 and len(jump['damageBoxes'])==12 and h['jumpDelay']==40
        covered.add(jump['id'])
    assert covered==affected[i],i
    report.append(dict(id=i,authority={'WCR':'AoG product corroborated','S8':'AoG product corroborated','V6':'HRT sheet','RP2':'RP2 sheet, release unresolved'}[code],
        page=1,drive=f['id'],sha256=f['sha256'],file=f['title'],revision=h['source']['revision'],year=year,
        printedCP=points,groups=groups,systems=sorted(covered),cells=queue[i]['counts']['schematic only']))
archives={}
for name,digest in [('Freedom_2258_Stage67.zip','a959cd849dd16e5a77d95844b6401bebb0878c5a3cea460625866b3abe7086eb'),
        ('House_Churio_SCS_Pack.zip','1091b14e947366a474951ac9740b365f0c74405d512c1adeea9351b19d4b6058'),
        ('House_Churio_Stage2_Pack.zip','74598d4c9bc48969bde4cefc853938026e9b051a96c79a33897d10877a421467')]:
    p=original(name)
    assert sha(p.read_bytes())==digest
    archives[name]=zipfile.ZipFile(p)
def rects(s):return sorted(b['rect'] for b in s['damageBoxes'])
for stem,slug,arcs in [('varla','varla-prido',{'twin_13':(240,120,240),'twin_14':(240,120,240),'heavy_15':(90,270,180)}),
                       ('mograth','mograth-churio',{'guardian_7':(0,360,360),'guardian_8':(0,360,360)})]:
    i=get(stem)
    f,t=readpage(i)
    draft=json.loads(archives['House_Churio_Stage2_Pack.zip'].read(slug+'/ship.json'))
    assert draft['customRefit']['combatPointsProvisional']
    first=json.loads(archives['House_Churio_SCS_Pack.zip'].read('churio_scs/'+slug+'/ship.json'))
    assert set(profiles(i))=={s['id'] for s in draft['scs']['systems']}
    for previous in (first,draft):
        for m in previous['weaponMounts']:
            if m['id'] in arcs:
                actual=tuple(m['arc'][k] for k in ['start','end','coverageDegrees'])
                assert actual==((270,90,180) if m['id'].startswith('twin_') else arcs[m['id']])
    for s in draft['scs']['systems']:
        a,b=rects(s),rects(profiles(i)[s['id']])
        assert len(a)==len(b) and all(abs(u-v)<=.006 for r,q in zip(a,b) for u,v in zip(r,q))
    for k,v in arcs.items():
        arc=next(m['arc'] for m in hulls[i]['weaponMounts'] if m['id']==k)
        assert (arc['start'],arc['end'],arc['coverageDegrees'])==v
    report.append(dict(id=i,authority='campaign refit',parent=f['sha256'],arcs=arcs,cells=queue[i]['counts']['schematic only']))
i=get('freedom')
f,t=readpage(i)
z=archives['Freedom_2258_Stage67.zip']
stage=json.loads(z.read('Freedom_2258_stage67_mapping.json'))
assert sha(z.read('Freedom_2258_stage63_editable.svg'))==stage['sourceSha256']
raw=original('old.mjs').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='35f861256c820d25fc130ee44ade167e65969dd0'
old=json.loads(raw.decode().split('export default ')[1].strip().rstrip(';'))
moves={}
for s in old['systems']:
    k=s['id']
    q=stage['systems'][k]
    assert rects(s)==sorted(b['rect'] for b in q.get('normalDamageBoxes',[])+q.get('megaboxes',[]))
    current=profiles(i)[k]
    assert s['boxes']==current['boxes']
    assert {b['id'] for b in s['damageBoxes']}=={b['id'] for b in current['damageBoxes']}
    before={b['id']:b['rect'] for b in s['damageBoxes']}
    for b in current['damageBoxes']:
        if before[b['id']]!=b['rect']:moves[b['id']]=[before[b['id']],b['rect']]
assert len(moves)==23 and len(old['systems'])==len(profiles(i))==60
assert sum(len(s['damageBoxes']) for s in old['systems'])==658
assert sha(z.read('Freedom_2258_stage67_mapping.json'))=='a99458499d9b96fbd3491403a3aef118d2f713132645b1359c6e2edb6470b7ef'
report.append(dict(id=i,authority='campaign refit',parent=f['sha256'],cells=658,moved=moves))
subprocess.run([sys.executable,base/'baseline-v1/verify-custom.py',*dirs],check=True)
i=get('constellation')
assert all(hulls[i][k]==v for k,v in load('baseline-v1/custom.json')[i].items() if k in ('combatPoints','rammingFactor','defence','jumpDelay','initiativeBonus','extraPower','accelerationCost'))
assert len(profiles(i))==49 and sum(len(s['damageBoxes']) for s in profiles(i).values())==725
report.append(dict(id=i,authority='custom design',source=load('baseline-v1/custom.json')[i]['sha256'],cells=725))
assert set(x['id'] for x in report)==set(queue) and sum(x['cells'] for x in report)==1634
print(Counter(r['authority'] for r in report))
(here/'register.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
