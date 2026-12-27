"""Reconcile individual source fields and directed sectors with frozen R1."""
import json
from pathlib import Path
from hashlib import sha256
FLEET = 'c3bd6bed4dcf2c66ce7dee3acab6429b2d377cde78fa232585644c8e65bb56e2'
BOOK = '3fabcf1ef4f89bc26c3395f7e1a9a3f6077d091e0f1c6ce4df01aa4c0dfb3cd3'
PAGES = dict(omega=109, sharlin=140, primus=172, vorchan=176, gquan=191)
from math import atan2, degrees, dist

ROOT = Path(__file__).resolve().parent.parent
SHEETS = dict(omega='earth', gquan='narn', sharlin='minbari', primus='centauri', vorchan='centauri')
# Independent p1 card readings: control, penalty, interval, intercept, turns, power, damage prefix.
CARDS = {
    'battle-laser': ([4,3,-3], -1,4,None,3,6,'4d10+12'),
    'neutron-laser': ([4,4,1], -1,4,None,3,6,'4d10+15'),
    'heavy-laser-cannon': ([3,2,-4], -1,3,None,4,6,'4d10+20'),
    'twin-array': ([4,5,6], -2,1,-2,1,2,'1d10+4'),
    'fusion-cannon': ([3,3,4], -1,1,-2,1,1,'1d10+9'),
    'standard-particle-beam': ([4,4,4], -1,1,-2,1,1,'1d10+6'),
    'heavy-pulse-cannon': ([4,3,-1], -1,2,-1,3,4,'15 damage'),
    'light-pulse-cannon': ([3,3,4], -2,1,-2,1,2,'8 damage'),
    'energy-mine': ([None]*3,0,None,None,2,4,'30/10'),
    'electro-pulse-gun': ([None,None,3],-3,1,None,2,3,'Forced Dropout'),
    'interceptor-mk-ii': ([None,None,8],-2,1,-4,1,2,'1d10+8'),
    'plasma-accelerator': ([3,1,-4],-1,1,None,3,5,'4d10+12 minus 1 per hex')
}
# Clockwise start and width in degrees, indexed by printed mount number.
GROUPS = {
 'omega': [(300,60,[1,5]),(0,60,[2,6]),(180,60,[3]),(120,60,[4]),
           (180,180,[*range(7,13),21]),(0,180,[*range(13,19),22]),
           (240,180,[19]),(300,180,[20]),(120,180,[23]),(60,180,[24])],
 'gquan': [(300,120,[1,2,3,4]),(270,180,[5,6,9,10]),(90,180,[7,8,11,12])],
 'sharlin': [(300,120,[1,2,3,4,7,8,9,10,25]),(120,120,[5,6,21,22,23,24]),
             (240,120,[11,12,13]),(180,120,[14,15]),(0,120,[16,17,18]),(60,120,[19,20])],
 'primus': [(240,120,[1,2]),(0,120,[3,4]),(240,240,[5,6,7,8]),
            (180,240,[9,10]),(300,240,[11,12])],
 'vorchan': [(300,120,[1]),(240,240,[2,3])]
}
def sectors(name):
    return {n:(start,width) for start,width,nums in GROUPS[name] for n in nums}

def bears(sector, bearing):
    if bearing is None:
        raise ValueError("Same hex needs the previous relative bearing")
    start,width = sector
    return (bearing-start)%360 <= width

def index(filename):
    return {r['id']:r for r in map(json.loads,(ROOT/filename).read_text().splitlines())}

def snap(start,width):
    a,b = (round(x/30)*30 for x in (start,start+width))
    if max(abs(start-a),abs(start+width-b)) > 10:
        raise ValueError("Unresolved sector endpoints")
    return a%360,b-a

def replay(path,hull):
    """Measure PDF wedges from successive curve endpoints, then match by position."""
    import fitz
    from scipy.optimize import linear_sum_assignment
    points=[]
    with fitz.open(path) as doc:
        for m in doc[0].get_cdrawings():
            col=m.get('fill')
            rect=fitz.Rect(m['rect'])
            if not col or not .1<col[0]<.65 or not 5<=max(rect.width,rect.height)<=29:
                continue
            items=m['items']
            lines=[z for z in items if z[0]=='l']
            curves=[z for z in items if z[0]=='c']
            if not curves or len(lines) not in (1,2): continue
            if len(lines)==1: centre=lines[0][1]
            else:
                shared=[p for p in lines[0][1:] if min(dist(p,q) for q in lines[1][1:])<.5]
                if len(shared)!=1: continue
                centre=shared[0]
            x,y=centre
            rays=[degrees(atan2(u-x,y-v)) for u,v in [curves[0][1]]+[c[-1] for c in curves]]
            width=sum((b-a+180)%360-180 for a,b in zip(rays,rays[1:]))
            points.append((x,y,(rays[0] if width>0 else rays[-1])%360,abs(width)))
    mounts=hull['weaponMounts']
    boxes={s['id']:[b['rect'] for b in s['damageBoxes']] for s in hull['scs']['systems']}
    def cost(m,p):
        x,y=p[:2]
        return min(dist((x,y),(min(max(a,x),c),min(max(b,y),d))) for a,b,c,d in boxes[m['id']])
    regular=[m for m in mounts if m['weaponId']!='standard-particle-beam']
    costs=[[cost(m,p) for p in points] for m in regular]
    ii,jj=linear_sum_assignment(costs)
    result={regular[i]['id']:points[j] for i,j in zip(ii,jj) if costs[i][j]<=85}
    for m in mounts:
        if m['weaponId']=='standard-particle-beam':
            anchor=(187 if m['mountNumber']<13 else 435,376)
            point=min(points,key=lambda p:dist(p[:2],anchor))
            if dist(point[:2],anchor)>15: raise ValueError('Missing shared arc')
            result[m['id']]=point
    return result

def audit(directory=None):
    hulls={h['id']:h for h in json.loads((ROOT/'datasets/hulls-resolved.json').read_text())}
    combat=index('certification/combat.jsonl')
    sources=index('baseline-v1/sources.jsonl')
    decisions=index('baseline-v1/decisions.jsonl')
    if directory:
        import fitz
        for filename, expected in [('fleet.pdf',FLEET),('compendium.pdf',BOOK)]:
            if sha256((directory/filename).read_bytes()).hexdigest()!=expected:
                raise ValueError('Wrong book '+filename)
    if hulls.keys()!=combat.keys(): raise ValueError('Census changed')
    holds=[]
    total=0
    for i,h in hulls.items():
        if {m['id'] for m in h['weaponMounts']}!=combat[i]['arc'].keys(): raise ValueError(i)
        for k,(_,_,error) in combat[i]['arc'].items():
            total+=1
            if error>10: holds.append([i,k])
    result={'screened':total,'outside_tolerance':sorted(holds),'studies':{}}
    for name,faction in SHEETS.items():
        i=f'{faction}-{name}-v3-2e-sf'
        h=hulls[i]
        source,=decisions[i]['source']
        digest=sources[source]['sha256']
        if directory:
            path=directory/(name+'.pdf')
            if sha256(path.read_bytes()).hexdigest()!=digest: raise ValueError(name)
            with fitz.open(directory/'fleet.pdf') as volume, fitz.open(path) as standalone:
                a,b=volume[PAGES[name]-1],standalone[0]
                if a.get_text().split()!=b.get_text().split() or a.get_pixmap(dpi=144).samples!=b.get_pixmap(dpi=144).samples:
                    raise ValueError('Page mismatch '+name)
            read=replay(path,h)
        cards=[]
        for w in h['weapons']:
            k=w['id']
            fc,pen,step,inter,turns,power,damage=CARDS[k]
            actual=(w['fireControl'],w['rangePenaltyPerHex'],w.get('rangeHexesPerStep',1 if pen else None),
                    w.get('intercept'),w.get('armingTurns') or w['firingOptions'][0]['turns'],w['powerRequired'])
            if actual!=(fc,pen,step,inter,turns,power) or not w['damage'].startswith(damage):
                raise ValueError((i,k,actual,w['damage']))
            if k=='twin-array' and w['firingOptions'][0]['shots']!=2: raise ValueError(k)
            if 'pulse-cannon' in k and (w['maximumPulses'],w['groupingRange'])!=(6,4): raise ValueError(k)
            cards.append(k)
        rows=[]
        for m in h['weaponMounts']:
            n,k,a=m['mountNumber'],m['id'],m['arc']
            expected=sectors(name)[n]
            u,w,e=combat[i]['arc'][k]
            if e>10 or snap(u,w)!=expected or (a['start'],a['coverageDegrees'])!=expected or a['end']%360!=(sum(expected)%360):
                raise ValueError((i,k,expected,a))
            if directory and snap(*read[k][2:])!=expected: raise ValueError((i,k,read[k]))
            rows.append([n,k,m['weaponId'],u,w,*expected])
        if len(rows)!=len(sectors(name)):raise ValueError(i)
        result['studies'][name]=dict(id=i,fleet_page=PAGES[name],sha256=digest,source=source,inventory_issues=decisions[i]['issues'],cards=cards,mounts=sorted(rows))
    result['book_digests']={'fleet':FLEET,'rules':BOOK}
    result['card_fields']=CARDS
    return json.loads(json.dumps(result))

if __name__=='__main__':
    import sys
    print(json.dumps(audit(Path(sys.argv[1]) if len(sys.argv)>1 else None),indent=2))
