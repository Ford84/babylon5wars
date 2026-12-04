"""Re-check every recorded rectangle and vector arc against the supplied official ZIP.
Usage: python verify.py '/path/to/centauri_official(2).zip'
Requires PyMuPDF. No original PDFs or font files included in this bundle.
"""
import sys, json, hashlib, zipfile, collections, math, re
from pathlib import Path
import fitz
root=Path(__file__).resolve().parent
z=zipfile.ZipFile(sys.argv[1]);results=[]
for file in sorted(root.glob('ship-imports/*/ship.json')):
    j=json.loads(file.read_text());src=z.read(j['source']['archiveMember']);assert hashlib.sha256(src).hexdigest()==j['source']['sha256']
    doc=fitz.open(stream=src,filetype='pdf');p=doc[0];assert list(p.rect)==[0,0,612,792]
    squares={tuple(round(v,3) for v in d['rect']) for d in p.get_drawings() if d['fill'] is not None and abs(d['rect'].width-6.75)<.02 and abs(d['rect'].height-6.75)<.02}
    hull=[tuple(b['rect']) for s in j['scs']['systems'] for b in s['damageBoxes']];shuttle=[tuple(b['rect']) for track in (j['smallCraftDamageTracks']['ordinaryShuttles']+j['smallCraftDamageTracks'].get('sourceOnlySurplusShuttleTracks',[])) for b in track]
    assert len(hull)+len(shuttle)==len(set(hull+shuttle))==len(squares) and set(hull+shuttle)==squares
    assert j['damageDiagram']['totalBoxes']==len(hull)
    ids={s['id']:s for s in j['scs']['systems']};assert len(ids)==len(j['scs']['systems'])
    assert all(sum(s['rows'])==s['boxes']==len(s['damageBoxes']) for s in ids.values())
    mounts=j['weaponMounts'];assert [m['mountNumber'] for m in mounts]==list(range(1,len(mounts)+1))
    assert all(ids[m['id']]['weaponCardId']==m['weaponId'] and ids[m['id']]['boxes']==m['damageBoxes'] and ids[m['id']]['armour']==m['armour'] for m in mounts)
    assert collections.Counter(m['weaponId'] for m in mounts)=={w['id']:w['mounts'] for w in j['weapons']}
    for sec,chart in j['hitCharts'].items():assert [i for a,b,t in chart for i in range(a,b+1)]==list(range(1,21)),sec
    arcs=[tuple(m['arc']['candidateVector']['rect']) for m in mounts];assert len(set(arcs))==len(mounts)
    for arc in arcs:assert any(all(abs(x-y)<.0001 for x,y in zip(d['rect'],arc)) for d in p.get_drawings() if d['fill'] is not None)
    assert not j['selectable'] and not j['automaticCombatReady'];assert all(m['arc']['verified'] == (m['mountNumber'] not in j['verification']['unresolvedArcMounts']) for m in mounts)
    assert all(s['verified'] for s in ids.values())
    assert len(j['smallCraftDamageTracks']['ordinaryShuttles'])==j['shuttles']
    results.append(dict(ship=j['name'],systems=len(ids),shipBoxes=len(hull),shuttleBoxes=len(shuttle),mounts=len(mounts),sourceHashMatches=True,exactDamageRectanglePartition=True,uniqueArcVectors=True,completeD20Charts=True,disabled=True))
f=json.loads((root/'fighter-imports/sitara/fighter.json').read_text());src=z.read(f['source']['archiveMember']);assert hashlib.sha256(src).hexdigest()==f['source']['sha256'];doc=fitz.open(stream=src,filetype='pdf');p=doc[0]
squares={tuple(round(v,3) for v in d['rect']) for d in p.get_drawings() if d['fill'] is not None and abs(d['rect'].width-9)<.02 and abs(d['rect'].height-9)<.02};coords=[]
for flight in f['flightTracks']:
    assert len(flight['fighters'])==6
    for fighter in flight['fighters']:
        assert len(fighter['damageBoxes'])==10;coords.extend(map(tuple,fighter['damageBoxes']));coords.extend([tuple(fighter['droppedOutRect']),tuple(fighter['destroyedRect'])])
assert len(coords)==len(set(coords))==len(squares)==576 and set(coords)==squares
assert not f['selectable'];results.append(dict(ship=f['name'],flights=8,fighters=48,damageBoxes=480,statusBoxes=96,exactDamageRectanglePartition=True,disabled=True))
print(json.dumps(results,indent=2))
