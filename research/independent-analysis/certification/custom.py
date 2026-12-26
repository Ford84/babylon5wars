"""Compare campaign revisions with their own sources, keeping parent readings separate."""
from pathlib import Path
import hashlib,json,zipfile
def custom(folder):
    p=Path(folder)/'House_Churio_Stage2_Pack.zip'
    reviewed=Path(folder)/"Confederation_Constellation_Reviewed.pdf"
    assert hashlib.sha256(reviewed.read_bytes()).hexdigest()=="aea1cd91653f0a8706aa480b45227752bba578c6d409503bd8a0515e45fb5adb"
    assert hashlib.sha256(p.read_bytes()).hexdigest()=='74598d4c9bc48969bde4cefc853938026e9b051a96c79a33897d10877a421467'
    with zipfile.ZipFile(p) as z:
        data=[json.loads(z.read(n)) for n in z.namelist() if n.endswith('ship.json')]
    return data

def campaign(i,armour,arcs,copies):
    if i.startswith('confederation-'):
        # Interim reviewed schematic. No independent hybrid or tactical map certification.
        ratings=dict(engine=2,reactor=4,sensors=3,command=4,hangar=3,jump_aft_centre=5,tractor=None,
            forward_structure=2,aft_structure=2,primary_structure=3,regen_generator=4)
        for k in armour:
            if k in ratings:value=ratings[k]
            elif k.startswith('regen_'):value=3
            elif k.startswith(('warp_', 'aft_thrust_', 'phaser_', 'interceptor_', 'heavy_interceptor_', 'photon_', 'hybrid_')):value=2
            else:raise ValueError(k)
            armour[k]=['interim',value]
        arcs.clear()
        for k,(u,w) in interim().items():arcs[k]=(None,None,u,w)
        return
    if i not in ('centauri-primus-varla-prido','centauri-mograth-churio'):return
    keys={'twin_13':(240,240),'twin_14':(240,240),'heavy_15':(90,180)} if 'primus' in i else {'guardian_7':(0,360),'guardian_8':(0,360)}
    data=next(x for x in copies if set(keys)<={s['id'] for s in x['scs']['systems']})
    for k,(u,w) in keys.items():arcs[k]=(None,None,u,w)
    for s in data['scs']['systems']:
        k=s['id']
        if k in keys or k=='jump_aft_centre' and 'mograth' in i:armour[k]=['draft',s['armour']]
    return data['hitCharts']

def interim():
    return {**{'phaser_'+str(j):((315 if j<4 else 135),90) for j in range(8)},
            **{'interceptor_'+str(j):(v,180) for j,v in enumerate([270]*4+[90,90,180,180,0,0])},
            'heavy_interceptor_0':(180,180),'heavy_interceptor_1':(0,180),
            'heavy_interceptor_2':(0,360),'heavy_interceptor_3':(0,360),
            'photon_forward':(270,180),'photon_aft':(90,180)}
