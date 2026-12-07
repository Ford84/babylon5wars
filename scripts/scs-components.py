"""Source-labelled vector component candidates; never an activation verdict."""
import math
import re
from collections import defaultdict
import fitz

SYSTEM_NAMES = {'thruster':'thruster','c c':'command','command control':'command',
                'sensors':'sensor','sensor':'sensor','engine':'engine',
                'jump engine':'jump-engine','jump drive':'jump-engine',
                'reactor':'reactor','hangar':'hangar','structure':'structure'}


def normal_name(value):
    return ' '.join(re.sub(r'[^a-z0-9]+',' ',value.lower()).split())


def signature(d, closed=True):
    """Vector outline topology invariant to start point, rotation and scale."""
    items=d['items']
    if len(items)<(4 if closed else 2) or len(items)>200 or any(t[0] not in ('l','c') for t in items):
        return None
    if closed and items[0][1].distance_to(items[-1][-1])>.35:
        return None
    if any(a[-1].distance_to(b[1])>.35 for a,b in zip(items,items[1:])):
        return None
    tokens=[]
    for t in items:
        dx,dy=t[-1].x-t[1].x,t[-1].y-t[1].y
        if math.hypot(dx,dy)<.05: continue
        direction=round(math.atan2(dy,dx)*4/math.pi)%8
        token=(t[0],direction)
        if tokens and token[0]=='l' and token==tokens[-1]:continue
        tokens.append(token)
    if closed and len(tokens)>1 and tokens[0][0]=='l' and tokens[0]==tokens[-1]:tokens.pop()
    if len(tokens)<(4 if closed else 2):return None
    variants=[]
    for seq in (tokens,[(k,(v+4)%8) for k,v in reversed(tokens)]):
        for shift in range(0,8,2):
            rot=[(k,(v+shift)%8) for k,v in seq]
            variants.extend(tuple(rot[i:]+rot[:i]) for i in (range(len(rot)) if closed else range(1)))
    return min(variants)


def legend_templates(items, drawings, weapon_names=()):
    """Read explicit names beside icon recognition drawings on the same sheet."""
    out=defaultdict(set)
    heads=[t for t in items if normal_name(t['text'])=='icon recognition']
    for h in heads:
        x,y,X,Y=h['rect']
        labels=[t for t in items if x+12<t['rect'][0]<x+65 and Y-2<t['rect'][1]<y+220 and re.fullmatch(r'[A-Za-z][A-Za-z &/()\-]{1,40}',t['text'])]
        if not labels:continue
        frames=[d['rect'] for d in drawings if d['rect'].x0<=x+3 and d['rect'].x1>=X-3 and d['rect'].y0<=y+3 and d['rect'].y1>Y+10 and d['rect'].width<160 and d['rect'].height<240]
        if not frames:continue
        frame=min(frames,key=lambda r:r.get_area())
        for t in labels:
            a,b,c,e=t['rect']
            if not frame.contains(fitz.Rect(t['rect'])):continue
            mid=(b+e)/2
            shapes=[]
            for d in drawings:
                r=d['rect']
                if r.x0<frame.x0 or r.x1>a+1 or r.width<5 or r.width>30 or r.height<4 or r.height>30 or abs((r.y0+r.y1)/2-mid)>5:continue
                name=normal_name(t['text'])
                cap=name in ('sensor','sensors','jump engine','jump drive')
                sig=signature(d,closed=not cap)
                if cap and (len(d['items']) not in (2,6) or (name in ('sensor','sensors') and not any(v[0]=='c' for v in d['items']))):continue
                if sig:shapes.append((r.get_area(),sig))
            if not shapes:continue
            sig=max(shapes,key=lambda q:q[0])[1]
            name=normal_name(t['text']); kind=SYSTEM_NAMES.get(name,'weapon' if name in weapon_names else 'unclassified')
            if len(sig)==4 and all(k=='l' for k,v in sig):continue
            out[('cap' if kind in ('sensor','jump-engine') else 'outline',sig)].add((kind,name))
    return out


def enclosed_cells(r,squares):
    return [tuple(c) for c in squares if r.x0-.2<=c[0] and r.y0-.2<=c[1] and r.x1+.2>=c[2] and r.y1+.2>=c[3] and r.get_area()>fitz.Rect(c).get_area()*1.15]


def outline_candidates(drawings, squares):
    """Assign complete cell sets to containing closed icon outlines, even staggered rows."""
    out=[]
    for d in drawings:
        r=d['rect']
        if d.get('fill') is None or not (12<=r.width<=150 and 9<=r.height<=150):continue
        sig=signature(d)
        if not sig or len(sig)==4 and all(k=='l' for k,v in sig):continue
        cells=enclosed_cells(r,squares)
        if not cells:continue
        out.append({'rect':list(r),'cells':sorted(cells),'signature':sig,'seqno':d['seqno']})
    return out


def component_candidates(drawings,squares,items,templates=None,weapon_names=()):
    """Only propose ownership where a labelled outline contains the cells."""
    own=legend_templates(items,drawings,weapon_names); all_labels=defaultdict(set)
    for source in (own,templates or {}):
        for sig,values in source.items():all_labels[sig].update(values)
    choices=[]
    for o in outline_candidates(drawings,squares):
        labels=own.get(('outline',o['signature'])) or all_labels.get(('outline',o['signature']),set())
        if not labels:continue
        kinds={k for k,n in labels}; names={n for k,n in labels}
        if len(kinds)!=1 or (kinds=={'weapon'} and len(names)!=1):continue
        kind=next(iter(kinds))
        choices.append({**o,'kind':kind,'labels':sorted(names),'evidence':'local-legend' if own.get(('outline',o['signature'])) else 'reference-legend','verified':False})
    # Sensors and jump engines have rectangular bodies plus distinctive caps.
    # A rectangle alone is never evidence of either system.
    caps=[]
    for d in drawings:
        r=d['rect']
        if d.get('fill') is None or not (12<=r.width<=150 and 3<=r.height<=40):continue
        sig=signature(d,closed=False)
        labels=own.get(('cap',sig)) or all_labels.get(('cap',sig),set())
        kinds={k for k,n in labels}
        if len(kinds)==1 and next(iter(kinds)) in ('sensor','jump-engine'):
            caps.append((d,next(iter(kinds)),labels))
    for d in drawings:
        r=d['rect']
        if not (12<=r.width<=150 and 9<=r.height<=150):continue
        sig=signature(d);open_body=signature(d,closed=False)
        if not (sig and len(sig)==4 and all(k=='l' for k,v in sig) or len(d['items'])==1 and d['items'][0][0] in ('re','qu') or open_body and len(open_body)==5 and all(k=='l' for k,v in open_body) and len({v for k,v in open_body})==4 and open_body[0]==open_body[-1]):continue
        adjacent=[(cap,kind,labels) for cap,kind,labels in caps if abs(cap['rect'].x0-r.x0)<.5 and abs(cap['rect'].x1-r.x1)<.5 and (abs(cap['rect'].y1-r.y0)<.5 or abs(cap['rect'].y0-r.y1)<.5)]
        kinds={kind for cap,kind,labels in adjacent}
        if len(kinds)!=1:continue
        kind=next(iter(kinds))
        if kind=='jump-engine' and not (any(abs(cap['rect'].y1-r.y0)<.5 for cap,_,_ in adjacent) and any(abs(cap['rect'].y0-r.y1)<.5 for cap,_,_ in adjacent)):continue
        cells=enclosed_cells(r,squares)
        if cells:choices.append({'rect':list(r),'cells':sorted(cells),'seqno':d['seqno'],'kind':kind,'labels':sorted({n for cap,k,labels in adjacent for _,n in labels}),'evidence':'labelled-compound-outline','verified':False})
    choices.sort(key=lambda c:(fitz.Rect(c['rect']).get_area(),c['seqno']))
    used=set();result=[]
    for c in choices:
        cells=set(c['cells'])
        if cells&used:continue
        used.update(cells);c.pop('signature',None);result.append(c)
    return result, [r for r in squares if tuple(r) not in used]


def circle_values(drawings, items):
    """Printed numeric circles only; do not confuse mount numbers with armour."""
    out=[]
    for d in drawings:
        r=d['rect']
        if not (6<=r.width<=24 and abs(r.width-r.height)<.5 and len(d['items'])==4 and all(t[0]=='c' for t in d['items'])):continue
        values=[t for t in items if re.fullmatch(r'\d{1,2}',t['text']) and r.contains(fitz.Rect(t['rect']).tl+(fitz.Rect(t['rect']).br-fitz.Rect(t['rect']).tl)/2)]
        if len(values)==1:out.append({'rect':list(r),'value':int(values[0]['text']),'printed':values[0]})
    return out


def polygons(drawing):
    """Flatten filled vector subpaths once; PDF fill implicitly closes each path."""
    paths=[];vertices=[];last=None
    for t in drawing['items']:
        if t[0] not in ('l','c'):
            return []
        if last is not None and last.distance_to(t[1])>.35:
            if len(vertices)>=3:paths.append(vertices+[last])
            vertices=[]
        if t[0]=='l':vertices.append(t[1])
        else:
            a,b,c,d=t[1:]
            for i in range(8):
                u=i/8;v=1-u
                vertices.append(a*(v**3)+b*(3*v*v*u)+c*(3*v*u*u)+d*(u**3))
        last=t[-1]
    if len(vertices)>=3:paths.append(vertices+[last])
    return paths


def point_inside(point,paths):
    x,y=point;inside=False
    for vertices in paths:
        for a,b in zip(vertices,vertices[1:]+vertices[:1]):
            if (a.y>y)!=(b.y>y) and x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x:inside=not inside
    return inside


def structure_candidates(drawings, items, residual_groups):
    """Find unoutlined, armoured hull grids. These are review candidates, not verified systems."""
    hulls=[d for d in drawings if d.get('fill') is not None and .2<min(d['fill'])<=max(d['fill'])<.95 and d['rect'].width>120 and d['rect'].height>180 and d['rect'].get_area()>25000 and max(d['fill'])-min(d['fill'])<.15 and len(d['items'])>=8]
    hull_paths=[polygons(d) for d in hulls]
    if not any(hull_paths):return [],residual_groups
    circles=circle_values(drawings,items);result=[];rest=[]
    for cells in residual_groups:
        r=fitz.Rect(min(c[0] for c in cells),min(c[1] for c in cells),max(c[2] for c in cells),max(c[3] for c in cells))
        if len(cells)<8 or not all(any(point_inside(((c[0]+c[2])/2,(c[1]+c[3])/2),paths) for paths in hull_paths) for c in cells):rest.append(cells);continue
        enclosing=[d for d in drawings if d not in hulls and d['rect'].contains(r) and d['rect'].get_area()>r.get_area()*1.06 and d['rect'].width<160 and d['rect'].height<160 and d.get('fill') is not None]
        if enclosing:rest.append(cells);continue
        options=[]
        for a in circles:
            p=fitz.Rect(a['rect']);x=(p.x0+p.x1)/2;y=(p.y0+p.y1)/2
            if r.x0<=x<=r.x1 and 0<=p.y0-r.y1<=15:options.append(a)
            elif r.y0<=y<=r.y1 and (0<=r.x0-p.x1<=15 or 0<=p.x0-r.x1<=15):options.append(a)
        if len(options)!=1:rest.append(cells);continue
        result.append({'rect':list(r),'cells':cells,'kind':'structure','labels':['structure'],'evidence':'unoutlined-armoured-hull-grid','armourCandidate':options[0],'verified':False})
    return result,rest


def compare_components(candidates, profiles, catalog=()):
    """Compare exact source geometry with existing reviewed registrations without rewriting them."""
    out=[]
    for h in profiles:
        for s in h.get('scs',{}).get('systems',[]):
            if s.get('verified') is not True:continue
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
            if len(matches)!=1:
                out.append({'hull':h['id'],'system':s['id'],'status':'unresolved-geometry'})
            else:
                c=matches[0]
                same_kind=c['kind']==s['kind']
                numeric=c.get('numericEvidence',{});checks=[]
                for key,e in numeric.get('values',{}).items():
                    actual=s.get(key)
                    if key=='powerRequired' and same_kind and s['kind']=='weapon':
                        matches=[w for w in catalog if w.get('id')==s.get('weaponCardId')]
                        if len(matches)==1:actual=matches[0].get('powerRequired')
                    status=('review-kind-difference' if not same_kind and key!='armour' else
                            'review-missing-runtime' if actual is None else
                            'match' if actual==e['value'] else 'review-value-difference')
                    checks.append({'field':key,'status':status,'registered':actual,'source':e})
                out.append({'hull':h['id'],'system':s['id'],'status':'kind-match' if same_kind else 'review-kind-difference','registeredKind':s['kind'],'sourceKindCandidate':c['kind'],'sourceLabels':c['labels'],'cells':len(cells),'evidence':c['evidence'],'numericComparisons':checks,'unresolvedNumericFields':numeric.get('unresolved',[])})
    return out


def shuttle_track_candidates(drawings,items,residual_groups):
    """Separate printed shuttle damage tracks from hull component groups."""
    found=[];used=set()
    for h in items:
        if not re.fullmatch(r'HANGAR(?:\s+\d+)?',h['text'],re.I):continue
        x,y,X,Y=h['rect']
        frames=[d['rect'] for d in drawings if d['rect'].x0<=x+2 and d['rect'].y0<=y+2 and d['rect'].x1>=X-2 and d['rect'].y1>=Y+15 and d['rect'].width<180 and d['rect'].height<180]
        if not frames:continue
        frame=min(frames,key=lambda r:r.get_area())
        counts=[(int(m[1]),t) for t in items if frame.contains(fitz.Rect(t['rect'])) and (m:=re.match(r'^(\d+)\s+Shuttles?\b',t['text'],re.I))]
        if len(counts)!=1 or counts[0][0]<=0:continue
        count,printed=counts[0]
        tracks=[(i,g) for i,g in enumerate(residual_groups) if i not in used and all(frame.contains(fitz.Rect(c)) and c[1]>=printed['rect'][3] for c in g)]
        if len(tracks)!=count or len({len(g) for i,g in tracks})!=1:continue
        for i,g in tracks:
            used.add(i)
            found.append({'kind':'shuttle','cells':g,'printedComplement':printed,'hangarRect':list(frame),'verified':False})
    return found,[g for i,g in enumerate(residual_groups) if i not in used]


def numeric_symbols(drawings, items):
    """Read numbered armour circles and power diamonds, not plain mount labels."""
    result={}
    numbers=[t for t in items if re.fullmatch(r'\d{1,3}',t['text'].strip())]
    for d in drawings:
        r=d['rect']; it=d['items']
        if not (6<=r.width<=25 and abs(r.width-r.height)<.6 and len(it)==4):continue
        if all(t[0]=='c' for t in it) and it[0][1].distance_to(it[-1][-1])<.4:
            role='armour'
        elif all(t[0]=='l' for t in it) and it[0][1].distance_to(it[-1][-1])<.4:
            expected=[(r.x0,(r.y0+r.y1)/2),(r.x1,(r.y0+r.y1)/2),((r.x0+r.x1)/2,r.y0),((r.x0+r.x1)/2,r.y1)]
            if not all(any(t[1].distance_to(fitz.Point(q))<.4 for t in it) for q in expected):continue
            role='powerRequired'
        else:continue
        matches=[t for t in numbers if r.contains(center(t['rect']))]
        if len(matches)!=1:continue
        t=matches[0];key=(role,tuple(round(v,2) for v in r),t['text'])
        result[key]={'field':role,'value':int(t['text']),'rect':list(r),'printed':t,'method':'numbered-circle' if role=='armour' else 'numbered-diamond'}
    return list(result.values())


def center(rect):
    r=fitz.Rect(rect)
    return fitz.Point((r.x0+r.x1)/2,(r.y0+r.y1)/2)


def edge_gap(symbol,rect):
    """Distance to an icon edge, with centre projected onto that edge."""
    s=fitz.Rect(symbol);r=fitz.Rect(rect);p=center(s)
    if r.contains(p):return math.inf
    distances=[]
    if r.x0-1<=p.x<=r.x1+1:distances.extend((r.y0-s.y1,s.y0-r.y1))
    if r.y0-1<=p.y<=r.y1+1:distances.extend((r.x0-s.x1,s.x0-r.x1))
    return min((max(0,v) for v in distances if v>=-min(3,s.width/4)),default=math.inf)


def weapon_power_cards(drawings,items,symbols):
    """Associate diamonds with a uniquely bounded weapon card and printed heading."""
    result=[]
    for t in items:
        if not re.fullmatch(r'Class:\s*[A-Za-z]+',t['text'],re.I):continue
        x,y,_,_=t['rect']
        headings=[h for h in items if abs(h['rect'][0]-x)<=3 and 2<=y-h['rect'][1]<=18 and re.fullmatch(r'[A-Za-z][A-Za-z0-9 /()\-]{1,60}',h['text']) and normal_name(h['text'])!='weapon data']
        if len(headings)!=1:continue
        h=headings[0]
        frames=[d['rect'] for d in drawings if 40<=d['rect'].width<=180 and 22<=d['rect'].height<=160 and d['rect'].contains(center(h['rect'])) and d['rect'].contains(center(t['rect'])) and abs(d['rect'].y0-h['rect'][1])<=5 and d['rect'].y1>t['rect'][3]+10]
        if not frames:continue
        frame=min(frames,key=lambda r:r.get_area())
        if not any(frame.contains(center(q['rect'])) and re.match(r'^(?:Damage|Effect|Rate of Fire|Fire Control):',q['text'],re.I) for q in items):continue
        diamonds=[v for v in symbols if v['field']=='powerRequired' and frame.contains(fitz.Rect(v['rect']))]
        if len(diamonds)==1:result.append({'name':normal_name(h['text']),'heading':h,'cardRect':list(frame),'power':diamonds[0]})
    return result


def component_values(drawings,items,candidates):
    """Attach candidate values using source geometry; no missing value defaults."""
    symbols=numeric_symbols(drawings,items);cards=weapon_power_cards(drawings,items,symbols)
    card_symbols={tuple(c['power']['rect']) for c in cards}
    numbers=[t for t in items if re.fullmatch(r'\d{1,3}',t['text'].strip()) and not any(fitz.Rect(s['rect']).contains(center(t['rect'])) for s in symbols)]
    out=[{'values':{},'unresolved':[]} for c in candidates]
    # Require unique closest owner, and one symbol of a given type per owner.
    assignments=defaultdict(list)
    for s in symbols:
        if tuple(s['rect']) in card_symbols:continue
        scored=[]
        for i,c in enumerate(candidates):
            if s['field']=='powerRequired' and c['kind'] in ('weapon','structure','thruster','hangar','reactor'):continue
            gap=edge_gap(s['rect'],c['rect'])
            if gap<=15:scored.append((gap,i))
        scored.sort()
        if scored and (len(scored)==1 or scored[1][0]-scored[0][0]>1):assignments[(scored[0][1],s['field'])].append(s)
    for (i,field),ss in assignments.items():
        if len(ss)==1:out[i]['values'][field]=ss[0]
        else:out[i]['unresolved'].append({'field':field,'reason':'multiple adjacent symbols','evidence':ss})
    for i,c in enumerate(candidates):
        values=out[i]['values'];review=out[i]['unresolved'];kind=c['kind'];r=fitz.Rect(c['rect'])
        if kind=='structure' and 'armourCandidate' in c:
            a=c['armourCandidate']
            # Do not bypass exclusive symbol ownership with an independent guess.
            if 'armour' in values and values['armour']['value']!=a['value']:
                review.append({'field':'armour','reason':'structure evidence conflict','evidence':[values.pop('armour'),a]})
        if kind=='weapon':
            matched=[card for card in cards if card['name'] in c['labels']]
            if len(matched)==1:values['powerRequired']={**matched[0]['power'],'method':'printed-weapon-card','card':matched[0]['heading'],'cardRect':matched[0]['cardRect']}
            elif matched:review.append({'field':'powerRequired','reason':'multiple printed weapon cards','evidence':matched})
        if kind in ('thruster','engine','sensor','hangar'):
            areas=[r]
            if kind=='sensor':
                # The rating is in the distinctive dish adjoining the damage-grid body.
                areas=[d['rect'] for d in drawings if d.get('fill') is not None and 3<=d['rect'].height<=40 and abs(d['rect'].x0-r.x0)<.5 and abs(d['rect'].x1-r.x1)<.5 and abs(d['rect'].y1-r.y0)<.5 and signature(d,closed=False) and any(t[0]=='c' for t in d['items'])]
            matches=[t for t in numbers if any(a.contains(center(t['rect'])) for a in areas) and not any(fitz.Rect(cell).contains(center(t['rect'])) for cell in c['cells'])]
            if len(matches)==1:
                t=matches[0];values['iconValue']={'field':'iconValue','value':int(t['text']),'printed':t,'method':'sensor-dish' if kind=='sensor' else 'inside-component-outside-damage-grid','meaning':{'thruster':'thrust-rating','engine':'free-thrust','sensor':'sensor-strength','hangar':'launch-rate'}[kind]}
            elif matches:review.append({'field':'iconValue','reason':'multiple printed numbers','evidence':matches})
        expected=['armour']
        if kind in ('weapon','sensor','jump-engine'):expected.append('powerRequired')
        if kind in ('thruster','engine','sensor','hangar'):expected.append('iconValue')
        for field in expected:
            if field not in values and not any(q['field']==field for q in review):review.append({'field':field,'reason':'no unique source-backed value'})
    return out
