"""Enumerate every source and close identity by direct observation. No CP model."""
from visual import *
# Read directly from page one. Directions are forward, port, starboard, aft.
# Values: year, individual CP, ramming, jink, structure, initiative, offence,
# thrust, defence, armour, main weapon, damage, secondary weapon.
observations={
 'centauri-sentri-v3-2e-sf':[2202,42,21,8,10,18,7,12,'7557','3332','Light Particle Gun','1d6+2',None],
 'centauri-razik-v2-2e-sf':[2105,30,14,10,8,20,5,14,'6556','1221','Ultralight Particle Beam','1d6+1',None],
 'centauri-razarik-v2-2e-sf':[2105,35,14,10,8,20,4,12,'6556','1221','Ultralight Particle Beam','1d6+1','Light Ballistic Torpedo'],
 'centauri-rutarian-v2-2e-sf':[2258,75,22,8,11,18,5,10,'6446','4331','Light Particle Gun','1d6+2','Ion Bolt']}
flight=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {FIGHTER_CATALOG} from './shared/fighter-catalog.mjs'; console.log(JSON.stringify(FIGHTER_CATALOG))
"""],cwd=repo))
fighters={x['id']:x for x in flight}
unlinked={x['id']:x for x in rows('unassigned.jsonl')}
source=rows('sources.jsonl')
links={r['id']:r for r in rows('decisions.jsonl')}
known=set(H)|set(fighters)
assert len(source)==603
assert len(unlinked)==350 and len(links)==314 and len(known)==308
seen=set(); ledger=[]; identities=[]
for r in source:
    j=r['id']
    assert j not in seen
    seen.add(j)
    data=(archive/j).read_bytes()
    assert digest(data)==r['sha256']
    ids=r['configurations']+r['possible']
    assert all(j in links[i]['source'] for i in ids)
    assert bool(ids)==(j not in unlinked)
    if r['possible']:
        i,=r['possible']
        x=fighters[i]
        with fitz.open(stream=data,filetype='pdf') as doc:
            assert len(doc)==1
            page=doc[0];text=page.get_text()
            assert i.split('-')[1] in text.lower() and 'Version '+i.split('-')[2][1:]+': 2E/SF' in text
            pixelHash=digest(render(page).tobytes())
        def faces(k):return ''.join(str(x[k][d]) for d in ['forward','port','starboard','aft'])
        values=[x[k] for k in ['serviceYear','combatPoints','rammingFactor','jinkingLimit','structureBoxes','initiativeBonus','offensiveBonus','freeThrust']]
        values+= [faces('defence'),faces('armour'),x['weapon']['name'],x['weapon']['damage'],(x.get('alternateWeapon') or x.get('ammunitionWeapon') or {}).get('name')]
        assert values==observations[i],(i,values)
        assert [x[k] for k in ['flightsPerPrintedSheet','fighterCount','turnCostDivisor','turnDelay','accelerationCost','decelerationCost','pivotCost','rollCost']]==[8,6,3,0,1,1,1,1]
        assert x['weapon']['guns']==2 and x['weapon']['linked'] and x['weapon']['rangePenaltyPerHex']==-2
        if 'razarik' in i:assert x['ammunitionWeapon']['capacity']==4 and x['ammunitionWeapon']['launchRate']==2
        if 'rutarian' in i:assert x['alternateWeapon']['damage']=='3d6' and x['alternateWeapon']['rechargeTurns']==2
        identities.append(dict(id=i,source=j,sha256=r['sha256'],page=1,render144=pixelHash,method='direct page identification',observed=values))
    if not ids:
        tag=unlinked[j]['tag']
        action='context only' if tag=='supporting text' else 'no registered identity established'
    else:
        tag='linked'
        action='catalogue evidence' if any(i in known for i in ids) else 'noncatalogue candidate'
    ledger.append(dict(id=j,ids=ids,tag=tag,action=action))
assert len(identities)==4
assert {i for r in ledger for i in r['ids']}==set(links)-{i for i in links if 'constellation' in i}
assert all(r['action']!='catalogue evidence' for r in ledger if r['id'] in unlinked)
(here/'census.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in ledger))
(here/'fighter-identities.json').write_text(json.dumps(identities,indent=2)+'\n')
print(Counter(r['action'] for r in ledger))
