"""Consolidate the publication and configuration exceptions without changing raw registers."""
from pathlib import Path
import json,re,hashlib,collections,subprocess
here=Path(__file__).resolve().parent
def read(n): return list(map(json.loads,(here/(n+'.jsonl')).read_text().splitlines()))
def emit(n,rows):
    (here/(n+'.jsonl')).write_text(''.join(json.dumps(x,sort_keys=True,separators=(',',':'))+'\n' for x in rows))
src=read('sources')
records=read('configurations')
audit={x['id']:x for x in read('comparison')}
profiles={x['id']:x for lane in ['hulls','fighters','excluded'] for x in read(lane)}
assert len(profiles)==len(records)==314 and len(audit)==283
pages=collections.defaultdict(list)
for x in read('printed'): pages[x['id']].append(x)
assert set(pages)=={x['id'] for x in src if x['mime']=='application/pdf'}|{'local:constellation.pdf'}
assert len(src)==603 and len({x['sha256'] for x in src})==602
# Visual inventory of first pages with no extracted fields. This identifies
# sheet type only. It cannot establish authority, values or system geometry.
visual={
 'Raider Delta-V2 Test3.pdf':'flight','raider Spitfire light fighter.pdf':'flight','Traga.pdf':'flight',
 'Minbari_Minipack1.pdf':'mixed supplement','raider Pulse gunboat.pdf':'small craft',
 'Raider plasma gunboats.pdf':'small craft','raider laser gunboat LCV.pdf':'small craft',
 'Sholan.pdf':'small craft','vorloncitadel.pdf':'installation'}
unassigned=[]
for x in src:
    if x['configurations'] or x['possible']: continue
    pp=pages[x['id']]
    classes=[v for p in pp for v in p['printedText'].get('class',[])]
    tag='undetermined'
    if x['mime'].startswith('image/'): tag='image sheet'
    elif not pp: tag='supporting text'
    elif not any(p['printedText'] for p in pp): tag=visual.get(x['title'],'platform sheet')
    elif any(re.search(r'Fighters?|Ftrs',v,re.I) for v in classes): tag='flight'
    elif any(re.search(r'Base|OSAT|Station',v,re.I) for v in classes): tag='installation'
    elif any(re.search(r'\b(ship|vsl|hcv|lcv|mcv|unit)\b',v,re.I) for v in classes): tag='platform sheet'
    elif any('jinkingLimit' in p['printedText'] for p in pp): tag='flight candidate'
    if 'Unofficial' in x['folder']: origin='labelled unofficial'
    elif re.fullmatch('Ships of the Fleet|Variants-.*|Showdowns-.*|Raiders-.*|Wars of .*|Dilgar Invasion',x['folder'][0]): origin='publication folder only'
    else: origin='other provenance'
    unassigned.append(dict(id=x['id'],tag=tag,origin=origin,pages=len(pp),disposition='exclude pending identity and authority'))
emit('unassigned',unassigned)
fighters=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {FIGHTER_CATALOG} from './shared/fighter-catalog.mjs'; console.log(JSON.stringify(FIGHTER_CATALOG))
"""],cwd=here.parents[2]))
byid={x['id']:x for x in fighters}
custom=json.loads((here/'custom.json').read_text())
design=json.loads((here.parents[1]/'confederation/constellation-test-profile.json').read_text())['sources']
adapt=custom['confederation-constellation-v1-2e-st']
assert design['confederationDesign']['sha256']==adapt['sha256']
assert design['weapons']['sha256']==adapt['related']['Confed Weapon Table.docx']
assert design['originalSCS']['sha256']==custom['federation-constellation-v4-2e-st']['sha256']
resolved={h['id']:h for h in json.loads((here.parent/'datasets/hulls-resolved.json').read_text())}
for k in ['combatPoints','accelerationCost','defence','rammingFactor','initiativeBonus','jumpDelay','extraPower']:
    assert resolved['confederation-constellation-v1-2e-st'][k]==adapt[k]
assert str(resolved['confederation-constellation-v1-2e-st']['serviceYear'])+'+'==adapt['serviceYear']
decisions=[]
for r in records:
    i=r['id']
    refs=r['matches']
    a=audit.get(i,{})
    evidence='digest'
    if r['titleOnly']:
        refs=r['titleOnly']
        assert len(refs)==1 and i in byid
        page=pages[refs[0]][0]
        assert page['versions']==[i.split('-')[2][1:]+': 2E/SF']
        for k in ['serviceYear','rammingFactor','jinkingLimit','combatPoints']:
            assert int(page['printedText'][k][0].split()[0])==byid[i][k]
        evidence='title, revision and four scalars only'
    if 'constellation' in i:
        refs=['local:constellation.pdf']
        if i.startswith('confederation'): refs.append('local:'+adapt['source'])
        evidence='design table 19 and separate parent' if i.startswith('confederation') else 'title, revision, eight scalars and bounds'
    assert refs
    issues=[]
    if r['state']=='excluded': issues.append('outside catalogue')
    if evidence!='digest': issues.append(evidence)
    if not r['authorityClaim']=='official-aog': issues.append('authority unresolved or nonstandard')
    if a and a['boxes']!=a['boundsFound']: issues.append('bounds incomplete')
    if 'review' in a.get('comparison',{}).values():
        if 'primordial' in i: issues.append('primordial derivative')
        elif 'freedom' in i or 'churio' in i or 'varla' in i: issues.append('campaign derivative')
        elif i.startswith('minbari'): issues.append('printed jammer option')
        elif i.startswith('narn'): issues.append('early price instruction')
        elif 'constellation' not in i: issues.append('dated variant versus sheet header')
    if profiles[i]['gaps']: issues.append('field review')
    decisions.append(dict(id=i,source=refs,basis=evidence,issues=issues,release='inventory only'))
emit('decisions',decisions)
print(collections.Counter(x['tag'] for x in unassigned))
print(collections.Counter(x['origin'] for x in unassigned))
print(collections.Counter(v for x in decisions for v in x['issues']))
print(collections.Counter(x['basis'] for x in decisions))

# Independent page-one visual reading of the Vorlon Light Cruiser.
v=resolved['vorlon-light-cruiser-v2-2e-sf']
assert v['source']['sha256']=='733c29f73501f32275cb2af5b0b68352cdcae000bf949b45be9de48559d7d596'
expected={}
for armour,boxes,ids in [
    (5,15,'lightning-1 lightning-2 lightning-3 lightning-4'),
    (5,25,'retro-thrust'),(6,70,'port-structure starboard-structure'),
    (6,48,'forward-structure'),(4,6,'em-shield-port em-shield-starboard em-shield-aft-port em-shield-aft-starboard'),
    (5,21,'port-thrusters starboard-thrusters'),(5,2,'hangar'),(6,9,'self-repair'),
    (6,18,'sensors'),(6,60,'primary-structure'),(6,16,'command'),(6,21,'engine'),
    (6,24,'power-capacitor'),(6,54,'aft-structure'),(5,16,'jump-drive'),
    (5,11,'aft-thruster-starboard-outer aft-thruster-port-outer aft-thruster-port-inner aft-thruster-starboard-inner')]:
    for key in ids.split(): expected[key]=(armour,boxes)
assert {s['id']:(s['armour'],len(s['damageBoxes'])) for s in v['scs']['systems']}==expected
uncertain=[]
for i,h in resolved.items():
    for mount in h.get('weaponMounts',[]):
        arc=mount.get('arc') or {}
        if re.search('propos|assum|infer|estimate|unverified',str(arc.get('source','')),re.I):
            uncertain.append(dict(id=i,mount=mount['id'],arc=arc,decision='withhold pending independent specification'))
emit('arc-exceptions',uncertain)
assert len(uncertain)==5
