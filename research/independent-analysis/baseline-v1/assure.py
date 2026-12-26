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
        evidence='custom parent only' if i.startswith('confederation') else 'title, revision, eight scalars and bounds'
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
