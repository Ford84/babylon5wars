"""Source-backed weapon mount and ship firing-arc candidates, not approvals."""
import math
import re
from collections import Counter
import fitz


def center(rect):
    r=fitz.Rect(rect)
    return (r.tl+r.br)/2


def bearing(origin,p):
    return math.degrees(math.atan2(p.x-origin.x,origin.y-p.y))%360


def lane(a):
    q=round(a/30)*30
    return q%360 if abs(a-q)<=9 else None


def arc_candidates(drawings):
    """Require a shaded vector sector and its seven-hex ship arc symbol."""
    hexes=[]
    for d in drawings:
        r=d['rect'];it=d['items']
        if not (1.7<=r.width<=6 and abs(r.width-r.height)<.8 and len(it)==6 and all(t[0]=='l' for t in it)):continue
        if it[0][1].distance_to(it[-1][-1])>.25:continue
        hexes.append((center(r),r.width,d['seqno']))
    results=[]
    for d in drawings:
        r=d['rect'];it=d['items'];f=d.get('fill')
        if not f or max(f)>.8 or max(f)-min(f)>.12 or not (4<r.width<35 and 4<r.height<35):continue
        full=len(it)==4 and all(t[0]=='c' for t in it) and abs(r.width-r.height)<2
        sector=len(it)>=3 and it[0][0]=='l' and it[-1][0]=='l' and all(t[0]=='c' for t in it[1:-1]) and it[0][1].distance_to(it[-1][-1])<.5
        if not (sector or full):continue
        origin=center(r) if full else it[0][1]
        hubs=[(p,w,seq) for p,w,seq in hexes if p.distance_to(origin)<=.7]
        if len(hubs)!=1:continue
        hub,w,seq=hubs[0]
        neighbours=[(p,k) for p,v,k in hexes if abs(v-w)<=.25 and .65*w<=p.distance_to(hub)<=1.2*w and abs(k-seq)<=12]
        if len(neighbours)!=6:continue
        if full:
            if not 2.8*w<=r.width<=6*w:continue
            start,end,span=0,0,360
            raw=[]
        else:
            a,b=bearing(origin,it[0][-1]),bearing(origin,it[-1][1]);start,end=lane(a),lane(b)
            if start is None or end is None or start==end:continue
            mids=[bearing(origin,t[-1]) for t in it[1:-2]]
            span=(end-start)%360
            if not mids: # one curve: sample cubic midpoint rather than endpoint
                t=it[1];p=(t[1]+t[2]*3+t[3]*3+t[4])/8;mids=[bearing(origin,p)]
            if any((v-start)%360>span+9 for v in mids):start,end=end,start;span=(end-start)%360
            if any((v-start)%360>span+9 for v in mids):continue
            raw=[round(a,2),round(b,2)]
        results.append({'center':list(origin),'rect':list(r),'start':start,'end':end,'coverageDegrees':span,'rawBoundaryBearings':raw,'method':'shaded-seven-hex-vector','sourcePath':d['seqno'],'verified':False})
    counts=Counter(tuple(round(x,1) for x in a['center']) for a in results)
    return [a for a in results if counts[tuple(round(x,1) for x in a['center'])]==1]


def distance(point,rect):
    r=fitz.Rect(rect);p=fitz.Point(point)
    return math.hypot(max(r.x0-p.x,0,p.x-r.x1),max(r.y0-p.y,0,p.y-r.y1))


def unique_assign(items, weapons, get_point, max_gap, margin):
    """Conservative one-to-one ownership; competing candidates remain unresolved."""
    proposed=[]
    for i,item in enumerate(items):
        p=get_point(item);scores=sorted((distance(p,c['rect']),j) for j,c in enumerate(weapons))
        if scores and scores[0][0]<=max_gap and (len(scores)==1 or scores[1][0]-scores[0][0]>margin):
            proposed.append((scores[0][1],i))
    counts=Counter(j for j,i in proposed)
    return {j:items[i] for j,i in proposed if counts[j]==1}


def weapon_mount_candidates(drawings,items,components,symbols,cards,normal_name):
    weapons=[c for c in components if c['kind']=='weapon']
    arcs=arc_candidates(drawings)
    # Mount labels are unencircled, outside all identified components, not in armour/power symbols.
    excluded=[fitz.Rect(s['rect']) for s in symbols]+[fitz.Rect(c['rect']) for c in components]+[fitz.Rect(a['rect']) for a in arcs]
    digits=[t for t in items if re.fullmatch(r'[1-9]\d?',t['text']) and t['rect'][3]-t['rect'][1]>=7 and not any(r.contains(center(t['rect'])) for r in excluded)]
    numbers=unique_assign(digits,weapons,lambda t:center(t['rect']),18,2)
    counts=Counter(t['text'] for t in numbers.values())
    assignments=unique_assign(arcs,weapons,lambda a:fitz.Point(a['center']),30,3)
    result=[]
    for i,c in enumerate(weapons):
        number=numbers.get(i);arc=assignments.get(i)
        matched=[card for card in cards if normal_name(card['printed']['name']) in c['labels']]
        entry={'rect':c['rect'],'cells':c['cells'],'labels':c['labels'],'mountNumber':int(number['text']) if number and counts[number['text']]==1 else None,'mountNumberEvidence':number,'arcCandidate':arc,'weaponCardCandidate':matched[0] if len(matched)==1 else None,'verified':False,'reviewRequired':[]}
        for field in ('mountNumber','arcCandidate','weaponCardCandidate'):
            if entry[field] is None:entry['reviewRequired'].append(field)
        result.append(entry)
    return result,arcs


def compare_mounts(candidates,profiles):
    """Compare by physical damage-cell geometry, not possibly erroneous mount numbers."""
    results=[]
    for h in profiles:
        mounts={m['id']:m for m in h.get('weaponMounts',[])}
        for s in h.get('scs',{}).get('systems',[]):
            if s.get('kind')!='weapon' or s.get('verified') is not True:continue
            m=mounts.get(s['id'])
            if not m:continue
            cells=[b['rect'] for b in s.get('damageBoxes',[]) if len(b.get('rect',[]))==4]
            if not cells:continue
            matches=[]
            for c in candidates:
                remaining=list(c['cells'])
                if len(remaining)!=len(cells):continue
                for r in cells:
                    hits=[i for i,q in enumerate(remaining) if max(abs(a-b) for a,b in zip(r,q))<=.35]
                    if len(hits)!=1:break
                    remaining.pop(hits[0])
                if not remaining:matches.append(c)
            row={'hull':h['id'],'mount':m['id'],'checks':[]}
            if len(matches)!=1:row['status']='unresolved-geometry'
            else:
                c=matches[0]
                printed=c.get('weaponCardCandidate') or {}
                fields=[('mountNumber',m.get('mountNumber'),c.get('mountNumber')),
                        ('weaponId',m.get('weaponId'),printed.get('registeredId'))]
                arc=c.get('arcCandidate') or {};registered=m.get('arc') or {}
                fields.extend(('arc.'+k,registered.get(k),arc.get(k)) for k in ('start','end','coverageDegrees'))
                for key,actual,source in fields:
                    row['checks'].append({'field':key,'registered':actual,'sourceCandidate':source,'status':'review' if source is None or actual is None else 'match' if source==actual else 'review-difference'})
                row['status']='compared'
            results.append(row)
    return results
