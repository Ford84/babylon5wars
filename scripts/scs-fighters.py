"""Dedicated fighter/small-craft source evidence, not an executable import."""
import re
import math
from collections import Counter,defaultdict
import fitz


def classify(page):
    text=page.get_text()
    # Carrier hangar labels are insufficient: require fighter-specific stats and tracks.
    return bool(re.search(r'Flight\s+Level\s+Combat',text,re.I) and (re.search(r'(?:Ftr|Fighter|Flight)\s*#\s*\d+',text,re.I) or (re.search(r'Dropped Out',text,re.I) and re.search(r'Ftr Destroyed',text,re.I))) and re.search(r'Jinking\s+Limit:',text,re.I) and re.search(r'Free\s+Thrust:',text,re.I))


def centre(r):
    r=fitz.Rect(r);return ((r.x0+r.x1)/2,(r.y0+r.y1)/2)


def labels(page,phrase,textpage=None):
    return [list(r) for r in page.search_for(phrase,textpage=textpage)]


def fields(text):
    result={};conflicts={}
    specs={
        'class':r'Class:\s*((?:(?:Super[- ](?:Heavy|Hvy\.?)|Heavy|Medium|Med\.?|Light|Lt\.?)\s+(?:Fighters?|Ftrs?\.?)|Shuttles?))',
        'serviceYear':r'In[- ]Service(?: Date)?:\s*(\d{4})',
        'serviceEra':r'In[- ]Service(?: Date)?:\s*(Ancient|Primordial)',
        'combatPoints':r'Point Value:\s*(\d+)\s*each',
        'rammingFactor':r'Ramming (?:Factor|Value):\s*(\d+)',
        'jinkingLimit':r'Jinking Limit:\s*(\d+)\s*(?:Levels?|Lvls?)',
        'freeThrust':r'Free Thrust:\s*(\d+)',
        'offensiveBonus':r'Offensive Bonus:\s*([+-]?\d+)',
        'initiativeBonus':r'Initiative Bonus:\s*([+-]?\d+)',
        'defence.forward':r'Fwd/Aft Defen[cs]e:\s*(\d+)',
        'defence.port':r'Stb/Port Defen[cs]e:\s*(\d+)',
        'accelerationCost':r'Accel/Decel Cost:\s*(\d+)\s*Thrust',
        'pivotCost':r'Pivot Cost:\s*(\d+)\s*Thrust',
        'rollCost':r'Roll Cost:\s*(\d+)\s*Thrust',
        'turnCostPrinted':r'Turn Cost:\s*(\d+(?:\s*/\s*\d+)?\s*Speed)',
        'turnDelayPrinted':r'Turn Delay:\s*(\d+(?:\s*/\s*\d+)?(?:\s*Speed)?)',
    }
    for k,pattern in specs.items():
        found=[(m[1].strip(),m[0]) for m in re.finditer(r'(?im)^\s*'+pattern+r'[^\S\n]*(?:\x03)?[^\S\n]*$',text)]
        vals={int(v) if re.fullmatch(r'[+-]?\d+',v) else v for v,_ in found}
        if len(vals)==1:result[k]={'value':next(iter(vals)),'printed':[t for _,t in found]}
        elif vals:conflicts[k]=[t for _,t in found]
    for a,b in [('defence.forward','defence.aft'),('defence.port','defence.starboard'),('accelerationCost','decelerationCost')]:
        if a in result:result[b]=dict(result[a])
    # Parenthetical defences can be configuration-dependent: retain the pair,
    # without assuming which value is unshielded or which equipment applies.
    for direction,label in [('forward','Fwd/Aft'),('port','Stb/Port')]:
        pairs=re.findall(r'(?im)^\s*'+label+r' Defen[cs]e:\s*(\d+)\s*\((\d+)\)[^\S\n]*$',text)
        if len(set(pairs))==1:
            result['alternativeDefence.'+direction]={'value':[int(v) for v in pairs[0]],'printed':pairs}
            result.pop('defence.'+direction,None)
            result.pop('defence.'+('aft' if direction=='forward' else 'starboard'),None)
    # A bare points value is evidence, not a guessed per-fighter cost.
    bare=re.findall(r'(?im)^\s*Point Value:[ \t]*(\d+)[ \t]*$',text)
    if len(set(bare))==1:result['unqualifiedPointValue']={'value':int(bare[0]),'printed':bare}
    return result,conflicts


def armour(page,drawings):
    heads=labels(page,'ARMOR')+labels(page,'ARMOUR');out=[]
    words=page.get_text('words')
    for h in heads:
        hx,hy=centre(h);circles={}
        for d in drawings:
            r=d['rect'];x,y=centre(r)
            if not (6<=r.width<=25 and abs(r.width-r.height)<.6 and len(d['items'])==4 and all(t[0]=='c' for t in d['items']) and abs(x-hx)<30 and h[3]-2<y<h[3]+48):continue
            circles[tuple(round(v,2) for v in r)]=r
        if len(circles)!=4:continue
        rs=list(circles.values());top=min(rs,key=lambda r:centre(r)[1]);bottom=max(rs,key=lambda r:centre(r)[1]);left=min(rs,key=lambda r:centre(r)[0]);right=max(rs,key=lambda r:centre(r)[0])
        if len({tuple(r) for r in (top,bottom,left,right)})!=4:continue
        values={}
        for direction,r in zip(('forward','aft','port','starboard'),(top,bottom,left,right)):
            nums=[w for w in words if re.fullmatch(r'\d{1,2}',w[4]) and r.contains(fitz.Point(centre(w[:4])))]
            if len(nums)==1:values[direction]={'value':int(nums[0][4]),'rect':list(r),'printed':nums[0][4]}
        if values:out.append({'heading':h,'values':values,'verified':False})
    return out


def track_candidates(page,cells):
    """Use printed labels and separate status rows; never assume six or eight."""
    cells=sorted(set(tuple(c) for c in cells));flights=[];tracks=[];used=set()
    tp=page.get_textpage()
    def find(t):return labels(page,t,tp)
    def exact(r,t):return re.fullmatch(t,page.get_textbox(fitz.Rect(r),textpage=tp).strip(),re.I)
    cells=[c for i,c in enumerate(cells) if not any(max(abs(a-b) for a,b in zip(c,q))<.2 for q in cells[max(0,i-8):i])]
    drop=find('Dropped Out');destroy=find('Ftr Destroyed')
    flight_labels=[(i,f) for i in range(1,25) for f in find(f'Flight #{i}') if exact(f,rf'Flight\s*#\s*{i}')]
    expected=defaultdict(list);unassigned=[]
    for individual in (False,True):
        prefix='Fighter' if individual else 'Ftr'
        for n in range(1,25 if individual else 13):
            for h in find(f'{prefix} #{n}'):
                if not exact(h,rf'{prefix}\s*#\s*{n}'):continue
                x,y=centre(h)
                flight=None
                if not individual:
                    fs=[(x-centre(f)[0],i,f) for i,f in flight_labels if 0<x-centre(f)[0]<290 and abs(centre(f)[1]-(y+25))<50]
                    if fs:flight=min(fs)[1]
                    if flight is None:unassigned.append(h);continue
                expected[flight].append(n)
                if individual:
                    peers=[q for q in drop if 0<=q[0]-h[0]<=45 and h[1]<q[1]<h[3]+35]
                    if len(peers)!=1:continue
                    dr=peers[0];stop=dr[1];left=h[2];right=h[0]+145
                    status_x=None
                else:
                    peers=[q for q in drop if 0<x-q[2]<250 and 0<q[1]-y<95]
                    if not peers:continue
                    dr=min(peers,key=lambda q:(abs(q[1]-y),x-q[2]));stop=dr[1];left=x-22;right=x+22;status_x=x
                ds=[q for q in destroy if abs(q[2]-dr[2])<=5 and 0<q[1]-dr[1]<25]
                if len(ds)!=1:continue
                de=ds[0]
                def status(r):
                    opts=[c for c in cells if abs(centre(c)[1]-centre(r)[1])<=5 and (abs(centre(c)[0]-status_x)<=6 if status_x is not None else dr[2]<centre(c)[0]<right)]
                    return opts[0] if len(opts)==1 else None
                a,b=status(dr),status(de)
                damage=[c for c in cells if left<=centre(c)[0]<=right and (h[3]-2 if not individual else h[1]-4)<=c[1] and c[3]<=stop+2 and c not in (a,b)]
                if not damage or a is None or b is None or a==b or any(c in used for c in damage+[a,b]):continue
                used.update(damage+[a,b]);tracks.append({'flight':flight,'fighter':n,'label':h,'damageCells':[list(c) for c in damage],'dropoutCell':list(a),'destroyedCell':list(b),'verified':False})
    for f in sorted({i for i,_ in flight_labels}):
        ts=[t for t in tracks if t['flight']==f];numbers=sorted(t['fighter'] for t in ts);printed=sorted(expected[f])
        flights.append({'number':f,'fighters':numbers,'printedFighterLabels':printed,'complete':bool(printed) and numbers==printed and len(set(numbers))==len(numbers) and numbers==list(range(1,len(numbers)+1))})
    coverage={'printedCraftLabels':sum(len(ns) for ns in expected.values())+len(unassigned),'unassignedLabels':unassigned,'printedIndividualLabels':sorted(expected[None]),'unmatchedDropoutLabels':max(0,len(drop)-len([f for f in flights if f['complete']])-len([t for t in tracks if t['flight'] is None]))}
    return tracks,flights,coverage


def arc_diagrams(drawings):
    """Preserve shaded fighter hex masks, not ship angular sectors."""
    hexes={}
    for d in drawings:
        r=d['rect'];it=d['items'];f=d.get('fill')
        if not (3<=r.width<=18 and abs(r.width-r.height)<2 and len(it)==6 and all(t[0]=='l' for t in it) and it[0][1].distance_to(it[-1][-1])<.3):continue
        k=tuple(round(v,2) for v in r);shade=bool(f and max(f)<.85)
        if k not in hexes or shade:hexes[k]={'rect':list(r),'shaded':shade,'sourcePath':d['seqno']}
    pending=list(hexes.values());out=[]
    while pending:
        group=[pending.pop()];i=0
        while i<len(group):
            a=group[i];p=centre(a['rect']);w=a['rect'][2]-a['rect'][0]
            for j in range(len(pending)-1,-1,-1):
                b=pending[j];q=centre(b['rect']);v=b['rect'][2]-b['rect'][0]
                if abs(v-w)<.5 and .5*w<math.dist(p,q)<1.2*w:group.append(pending.pop(j))
            i+=1
        if len(group)<12 or not any(g['shaded'] for g in group):continue
        r=fitz.Rect(group[0]['rect'])
        for g in group:r|=fitz.Rect(g['rect'])
        if r.width>130 or r.height>130:continue
        markers=[list(d['rect']) for d in drawings if len(d['items'])==3 and all(t[0]=='l' for t in d['items']) and d.get('fill') and max(d['fill'])<.5 and d['rect'].width<6 and d['rect'].height<6 and any(fitz.Rect(g['rect']).contains(d['rect']) for g in group)]
        out.append({'rect':list(r),'hexes':sorted(group,key=lambda g:(g['rect'][1],g['rect'][0])),'originMarkers':markers,'verified':False})
    return out


def weapon_cards(text):
    rows=[l.strip().replace('\x03','') for l in text.splitlines() if l.strip()];out=[]
    keys=r'Number of Guns|Class|Damage|Range Penalty|Max(?:imum)? Range|Range|Fire Control|Rate of Fire|Intercept Rating|Ammunition|Missiles|Hit on|Cost'
    field=re.compile(r'^('+keys+r'):\s*(.+)$',re.I)
    for i,t in enumerate(rows[:-1]):
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 .\-/()&']{2,65}",t) or re.match(r'^(?:WEAPON DATA|SPECS|COMBAT STATS|SPECIAL NOTES|MANEUVERING|Flight|Ftr|Fighter|ARMOR|ARMOUR|Version|Initiative|Speed|Thrust Used|Jinking|Notes|Dropped Out)',t,re.I):continue
        if not field.match(rows[i+1]):continue
        values=defaultdict(list)
        for row in rows[i+1:]:
            m=field.fullmatch(row)
            if not m:break
            values[m[1].lower()].append(m[2])
        if 'damage' not in values or not ('number of guns' in values or 'class' in values or 'missiles' in values):continue
        card={'name':t,'printedFields':dict(values),'verified':False}
        guns=values.get('number of guns',[])
        if len(guns)==1 and (m:=re.fullmatch(r'(\d+)\s*(?:\((Linked)\))?',guns[0],re.I)):
            card['gunCountCandidate']=int(m[1])
            if m[2]:card['linkedCandidate']=True
            elif int(m[1])==1:card['linkedCandidate']=False
        out.append(card)
    return out


def analyse(page,cells):
    text=page.get_text();drawings=page.get_drawings();stats,conflicts=fields(text);tracks,flights,coverage=track_candidates(page,cells)
    counts=Counter(len(t['damageCells']) for t in tracks);combat=[]
    for m in re.finditer(r'(?im)^\s*(\d+(?:\s*-\s*\d+|\s+or more)?)\s+(above|below)\s*=\s*(\d+(?:/\d+)?|All)\s+Hit[s]?\s*$',text):
        combat.append({'relative':m[1]+' '+m[2],'fraction':m[3].lower(),'printed':m[0].strip()})
    cards=weapon_cards(text);arcs=arc_diagrams(drawings)
    # When multiple weapons or diagrams are printed, their association remains
    # unresolved. No angle or runtime firing-arc type is inferred from a mask.
    if len(cards)==len(arcs)==1:cards[0]['arcDiagramCandidateIndex']=0
    return {'fieldEvidence':stats,'conflictingFields':conflicts,'armourCandidates':armour(page,drawings),'fighterTracks':tracks,'printedFlights':flights,'trackCoverage':coverage,'structureBoxCounts':dict(counts),'flightLevelCombat':combat,'flightLevelCombatProhibited':bool(re.search(r'Do not use flight level\s+combat',text,re.I)),'weaponCardCandidates':cards,'fighterArcDiagrams':arcs,'positionedText':[{'text':''.join(s['text'] for s in l['spans']),'rect':list(l['bbox'])} for b in page.get_text('dict')['blocks'] for l in b.get('lines',[])],'verified':False}


def compare(report,profiles):
    """Only callers with exact PDF digest and page matches may supply profiles."""
    out=[]
    evidence=dict(report['fieldEvidence'])
    if len(report['armourCandidates'])==1:
        evidence.update({'armour.'+k:v for k,v in report['armourCandidates'][0]['values'].items()})
    if len(report['structureBoxCounts'])==1 and report['fighterTracks'] and not report['trackCoverage']['unmatchedDropoutLabels'] and report['trackCoverage']['printedCraftLabels']==len(report['fighterTracks']):
        evidence['structureBoxes']={'value':int(next(iter(report['structureBoxCounts']))),'printed':'consistent recovered damage tracks'}
    for profile in profiles:
        checks=[]
        for k,e in evidence.items():
            if k in ('class','serviceEra','turnCostPrinted','turnDelayPrinted','unqualifiedPointValue'):continue
            actual=profile
            for part in k.split('.'):actual=actual.get(part) if isinstance(actual,dict) else None
            checks.append({'field':k,'sourceCandidate':e['value'],'registered':actual,'status':'review' if actual is None else 'match' if actual==e['value'] else 'review-difference'})
        out.append({'id':profile['id'],'comparisons':checks})
    return out
