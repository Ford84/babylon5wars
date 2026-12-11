"""Historical configuration evidence. Never generate or approve runtime variants."""
import re
from collections import defaultdict
import fitz

YEAR=r'(?:1\d{3}|2\d{3})'
DATED=re.compile(r'^('+YEAR+r')\s*Refit\b',re.I)
ACTION=re.compile(r'^\s*(?:(\d+)\s*\.\s*)?(Replace|Add|Remove|Reduce|Increase|Change|Convert)\b',re.I)


def positioned(page):
    """Join horizontally touching spans only on the same baseline."""
    rows=[]
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines',[]):
            for s in l['spans']:
                t=s['text']
                if t.strip():rows.append({'text':t,'rect':list(s['bbox']),'baseline':s['origin'][1]})
    out=[]
    for t in sorted(rows,key=lambda t:(t['baseline'],t['rect'][0])):
        near=[q for q in out if abs(q['baseline']-t['baseline'])<.45 and -.5<=t['rect'][0]-q['rect'][2]<=1.8]
        if len(near)==1:
            q=near[0];gap=t['rect'][0]-q['rect'][2];q['text']+=('' if gap<.6 else ' ')+t['text'];q['rect']=list(fitz.Rect(q['rect'])|fitz.Rect(t['rect']))
        else:out.append(t.copy())
    for t in out:t['text']=' '.join(t['text'].split())
    return sorted(out,key=lambda t:(t['baseline'],t['rect'][0]))


def inside(rect,region,tolerance=.8):
    r=fitz.Rect(region);return (r+(-tolerance,-tolerance,tolerance,tolerance)).contains(fitz.Rect(rect))


def in_region(items,rect):return [t for t in items if inside(t['rect'],rect)]


def frames(drawings):
    result={}
    for d in drawings:
        r=d['rect'];it=d['items']
        if d.get('color') is None or not (45<=r.width<=210 and 10<=r.height<=460):continue
        if len(it)==1 and it[0][0] in ('re','qu') or len(it)==4 and all(t[0]=='l' for t in it):result[tuple(r)]=r
        for t in it:
            if t[0]=='re':
                q=fitz.Rect(t[1])
                if 45<=q.width<=210 and 10<=q.height<=460:result[tuple(q)]=q
        if len(it)>1 and all(t[0] in ('re','l') for t in it) and any(t[0]=='re' for t in it):result[tuple(r)]=r
    return list(result.values())


def replacements(rows):
    """Retain exact instruction wording; parse only an unambiguous with clause."""
    ops=[];current=None
    for t in rows:
        if m:=ACTION.match(t['text']):
            if current:ops.append(current)
            current={'number':int(m[1]) if m[1] else None,'action':m[2].lower(),'printed':t['text'],'evidence':[t]}
        elif current and re.search(r'[A-Za-z0-9]',t['text']) and not re.match(r'^(?:Point Value|In-Service Date|Class:|Version|TM &|SPECIAL NOTES)',t['text'],re.I):
            last=current['evidence'][-1]
            if 0<=t['baseline']-last['baseline']<=11 and t['rect'][0]>=current['evidence'][0]['rect'][0]-2:
                current['printed']+=' '+t['text'];current['evidence'].append(t);continue
            ops.append(current);current=None
        elif current:
            ops.append(current);current=None
    if current:ops.append(current)
    for op in ops:
        m=re.fullmatch(r'(?:\d+\s*\.\s*)?Replace\s+(.+?)\s+with\s+(.+?)\.?',op['printed'],re.I)
        if m:op['fromPrinted'],op['toPrinted']=m[1],m[2]
        mark=re.search(r'\b(shaded|hatched)\b',op['printed'],re.I)
        if mark:op['mark']=mark[1].lower()
        op['verified']=False
    return ops


def rating_tables(items,drawings):
    results=[]
    for frame in frames(drawings):
        rows=in_region(items,frame)
        armor=[t for t in rows if re.fullmatch(r'ARMOU?R REFIT',t['text'],re.I)]
        sensor=[t for t in rows if re.fullmatch(r'SENSOR REFIT',t['text'],re.I)]
        if len(armor)!=1 and len(sensor)!=1:continue
        labels=armor+sensor;head=min(labels,key=lambda t:t['rect'][1]);years=[t for t in rows if re.fullmatch(YEAR,t['text']) and 0<t['rect'][1]-head['rect'][1]<30]
        years.sort(key=lambda t:t['rect'][0]);ys=[int(t['text']) for t in years]
        if not years or ys!=sorted(set(ys)):continue
        cols=[(t['rect'][0]+t['rect'][2])/2 for t in years];values=[]
        for t in rows:
            if t['rect'][1]<=max(q['rect'][1] for q in years)+2 or t['rect'][2]>cols[0]-3 or not re.fullmatch(r'[A-Za-z][A-Za-z /&\-]*',t['text']) or re.search(r'REFIT|^System$',t['text'],re.I):continue
            kind='sensor-rating' if re.fullmatch(r'Sensor Rating',t['text'],re.I) else 'armour' if armor and (not sensor or t['rect'][1]<sensor[0]['rect'][1]) else None
            if not kind:continue
            found={}
            for i,x in enumerate(cols):
                matches=[q for q in rows if re.fullmatch(r'\d{1,2}',q['text']) and abs(q['baseline']-t['baseline'])<=2 and abs((q['rect'][0]+q['rect'][2])/2-x)<=5]
                if len(matches)==1:found[str(ys[i])]={'value':int(matches[0]['text']),'printed':matches[0]}
            if found:values.append({'label':t['text'],'kind':kind,'valuesByYear':found,'printed':t,'complete':len(found)==len(years)})
        if values:results.append({'rect':list(frame),'years':ys,'yearEvidence':years,'rows':values,'verified':False})
    return results


def panels(items,drawings):
    fs=frames(drawings);headers=[]
    for d in drawings:
        r=d['rect'];f=d.get('fill')
        if not f or max(f)>.35 or not (45<=r.width<=210 and 9<=r.height<=30):continue
        text=[t for t in items if inside(t['rect'],r,2.5)];top=[t for t in text if DATED.match(t['text'])]
        title=top[0] if len(top)==1 else next((t for t in text if re.fullmatch(r'(?:Raider|Capit)\b.+|CAPIT|H\.O\.T\. REFIT',t['text'],re.I)),None)
        if not title:continue
        if any(abs(r.x0-q['rect'][0])<1 and abs(r.y0-q['rect'][1])<1 for q in headers):continue
        headers.append({'rect':list(r),'title':title,'headerText':text})
    result=[]
    for h in headers:
        r=fitz.Rect(h['rect']);choices=[f for f in fs if abs(f.x0-r.x0)<2 and abs(f.x1-r.x1)<2 and f.y0<=r.y1+1 and f.y1>r.y1+8 and f.y0<=r.y1+2 and (f.y0>=r.y0-6 or any(abs(q['rect'][0]-r.x0)<2 and abs(q['rect'][1]-f.y0)<6 for q in headers))]
        # Unframed headings still supply text evidence, never an exclusion boundary.
        frame=max(choices,key=lambda f:f.y1) if choices else None
        end=min([frame.y1 if frame else 780]+[q['rect'][1] for q in headers if abs(q['rect'][0]-r.x0)<2 and q['rect'][1]>r.y1])
        region=fitz.Rect(r.x0,r.y0,r.x1,end);body=[t for t in in_region(items,region) if t['baseline']>=r.y1-1 and t not in h['headerText']]
        title=h['title']['text'];year=DATED.match(title);head=' '.join(t['text'] for t in items if inside(t['rect'],r,3.5));includes=re.findall(r'(?i)includes\s+('+YEAR+r')\s*refit',head+' '+' '.join(t['text'] for t in body))
        points=[(int(m[1]),t) for t in body if (m:=re.fullmatch(r'Point Value:\s*(\d+)',t['text'],re.I))]
        service=[(int(m[1]),t) for t in body if (m:=re.fullmatch(r'In[- ]Service Date:\s*('+YEAR+r')',t['text'],re.I))]
        ops=replacements(body)
        result.append({'title':title,'year':int(year[1]) if year else None,'includesYears':sorted(set(int(v) for v in includes)),'pointValue':points[0][0] if len(points)==1 else None,'pointEvidence':[t for _,t in points],'serviceYear':service[0][0] if len(service)==1 else None,'rect':list(region),'bounded':frame is not None,'headerEvidence':h['headerText'],'instructions':ops,'positionedText':body,'verified':False})
    return sorted(result,key=lambda p:(p['year'] is None,p['year'] or 0,p['rect'][1]))


def marked_cells(page,drawings,cells,allow_hatch=False):
    """Only record explicit cell-sized grey fills or repeated diagonal strokes."""
    out=[]
    # Some PDF tiling patterns are absent from get_drawings(). Sample the
    # interior (not outlines) only when the source explicitly mentions hatching.
    scale=6
    pix=page.get_pixmap(matrix=fitz.Matrix(scale,scale),colorspace=fitz.csGRAY,alpha=False) if allow_hatch else None
    samples=pix.samples if pix else None
    for cell in cells:
        r=fitz.Rect(cell);fills=[];diagonals=[]
        for d in drawings:
            q=d['rect'];f=d.get('fill')
            if f and .15<min(f)<=max(f)<.95 and max(f)-min(f)<.15 and max(abs(a-b) for a,b in zip(r,q))<=.45:fills.append(d.get('seqno'))
            if inside(q,r,.15) and len(d['items'])==1 and d['items'][0][0]=='l' and q.width>.5 and q.height>.5 and .45<q.width/q.height<2.2:diagonals.append(d.get('seqno'))
        pattern=False
        if pix and not fills and 3<=r.width<=12 and 3<=r.height<=12:
            x0,y0,x1,y1=(round(v*scale) for v in (r.x0+1,r.y0+1,r.x1-1,r.y1-1))
            if 0<=x0<x1<=pix.width and 0<=y0<y1<=pix.height:
                black={(x,y) for y in range(y0,y1) for x in range(x0,x1) if samples[y*pix.stride+x]<100};total=(x1-x0)*(y1-y0)
                if .06<=len(black)/total<=.55 and len(black)>10:
                    # Repeated diagonal pattern: diagonal continuity materially
                    # exceeds horizontal/vertical continuity. This is evidence only.
                    def rate(dx,dy):return sum((x+dx,y+dy) in black for x,y in black)/len(black)
                    pattern=max(rate(1,1),rate(1,-1))>max(rate(1,0),rate(0,1))+.08
        if fills or len(diagonals)>=3 or pattern:out.append({'rect':list(r),'marks':(['shaded'] if fills else [])+(['hatched'] if len(diagonals)>=3 or pattern else []),'fillPaths':fills,'hatchPaths':diagonals,'renderedHatchCandidate':pattern,'verified':False})
    return out


def analyse(page,drawings,cells):
    items=positioned(page);ps=panels(items,drawings);tables=rating_tables(items,drawings);conditional=[]
    for t in items:
        m=re.search(r'\b(After|Before|From|Until|Prior to)\s+('+YEAR+r')\b',t['text'],re.I)
        if m:
            nearby=[q for q in items if t['rect'][3]-1<=q['rect'][1]<=t['rect'][3]+24 and abs(q['rect'][0]-t['rect'][0])<22 and re.search(r'Vulnerable to Criticals|Ablated Armou?r|Sluggish',q['text'],re.I)]
            conditional.append({'printed':t,'relation':m[1].lower(),'year':int(m[2]),'nearbyTraitEvidence':nearby,'verified':False})
    other=[t for t in items if re.search(r'\b(?:refit|replace[sd]?|upgrad(?:e|ed)|shaded|hatched|optional|convert(?:ed)?|unreliable)\b',t['text'],re.I) and not any(inside(t['rect'],p['rect']) for p in ps+tables)]
    marks=marked_cells(page,drawings,cells,any(re.search(r'\bhatched\b',t['text'],re.I) for t in items)) if any(re.search(r'\b(shaded|hatched)\b',t['text'],re.I) for t in items) else []
    for p in ps:
        p['alternateCells']=[list(c) for c in cells if p['bounded'] and inside(c,p['rect'])]
    return {'panels':ps,'ratingTables':tables,'conditionalServiceNotes':conditional,'markedCells':marks,'otherRefitEvidence':other,'reviewRequired':bool(ps or tables or conditional or marks or other),'verified':False}


def exclude_alternates(report,items,drawings,cells):
    """Remove bounded alternate illustrations from base candidate recognition."""
    regions=[p['rect'] for p in report['panels'] if p['bounded']]
    def excluded(r):return any(inside(r,p) for p in regions)
    return ([t for t in items if not excluded(t['rect'])],[d for d in drawings if not excluded(d['rect'])],[c for c in cells if not excluded(c)])


def base_text(page,report):
    regions=[p['rect'] for p in report['panels'] if p['bounded']]
    if not regions:return page.get_text()
    return '\n'.join(''.join(s['text'] for s in l['spans'] if not any(inside(s['bbox'],r) for r in regions)) for b in page.get_text('dict')['blocks'] for l in b.get('lines',[]))

# Automatic, source-bound recipe proposals. The candidate is deliberately not
# accepted by the renderer until a human has resolved the remaining artwork.

def deduplicate_vector_cells(cells):
    """Collapse only coincident outlines (<=0.005 pt), not adjacent cells.
    Aurillia has two outlines printed twice, offset by 0.001 point.
    Keep the lexicographically first actual source rectangle as provenance.
    """
    result=[]
    for r in sorted(set(tuple(c) for c in cells)):
        if not any(max(abs(a-b) for a,b in zip(r,q)) <= .005 for q in result):
            result.append(r)
    return result

def plan_historical(page, cells, base, targets, digest, history=None):
    import math

    def require(ok, message):
        if not ok:
            raise ValueError(message)

    def rect(v):
        require(isinstance(v, (list, tuple)) and len(v) == 4 and all(isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) for x in v), 'Invalid geometry')
        x, y, X, Y = v
        require(0 <= x < X <= 612 and 0 <= y < Y <= 792, 'Geometry outside source page')
        return tuple(v)

    def year(h):
        return h.get('servicePeriod', {}).get('start', h.get('serviceYear'))

    def contains(a, b, tol=0):
        return a[0]-tol <= b[0] and a[1]-tol <= b[1] and a[2]+tol >= b[2] and a[3]+tol >= b[3]

    def overlaps(a, b):
        return max(a[0], b[0]) < min(a[2], b[2]) and max(a[1], b[1]) < min(a[3], b[3])

    def bounds(rs, pad=0):
        return (max(0, min(r[0] for r in rs)-pad), max(0, min(r[1] for r in rs)-pad),
                min(612, max(r[2] for r in rs)+pad), min(792, max(r[3] for r in rs)+pad))

    def norm(s):
        return ' '.join({'lt':'light', 'hvy':'heavy'}.get(w,w) for w in re.findall(r'[a-z0-9]+', s.lower()))

    require(re.fullmatch(r'[0-9a-f]{64}', digest or ''), 'Invalid source digest')
    require(tuple(page.rect) == (0, 0, 612, 792) and page.rotation == 0, 'Non-standard SCS page')
    require(not base.get('historicalRefitOf'), 'Expected original base record')
    require(all(isinstance(year(h), int) and not isinstance(year(h), bool) for h in [base]+list(targets)), 'Missing effective service year')
    records = [base] + sorted(targets, key=year)
    require(len({h['id'] for h in records}) == len(records), 'Duplicate configuration ID')
    require([year(h) for h in records] == sorted(set(year(h) for h in records)), 'Non-unique or out-of-order service years')
    for h in records:
        require(h.get('source', {}).get('sha256') == digest and h['source'].get('page') == 1, 'Source identity mismatch: '+h['id'])
        require(h is base or h.get('historicalRefitOf') == base['id'], 'Refit not linked to original base: '+h['id'])
        require(isinstance(h.get('combatPoints'), int), 'Missing registered point value')
    source = deduplicate_vector_cells(rect(c) for c in cells)
    require(source, 'No source vector cells')
    items = positioned(page)
    drawings = page.get_drawings()
    history = history if history is not None else analyse(page, drawings, source)
    panels = history.get('panels', [])
    tables = history.get('ratingTables', [])
    by_year = defaultdict(list)
    for p in panels:
        if p.get('year') is not None:
            by_year[p['year']].append(p)

    def dependencies(y):
        included, visiting, issues = set(), set(), []
        def visit(v):
            if v in visiting:
                issues.append('Cyclic printed dependency: '+str(v)); return
            if v in included: return
            if len(by_year[v]) != 1:
                issues.append('Missing or ambiguous printed refit panel: '+str(v)); return
            visiting.add(v)
            for earlier in by_year[v][0].get('includesYears', []):
                if not isinstance(earlier, int) or earlier >= v:
                    issues.append('Invalid printed dependency: '+str(earlier)); continue
                visit(earlier)
            visiting.remove(v)
            included.add(v)
        if y != year(base): visit(y)
        return sorted(included), issues

    # Reused mount numbers are not track identities; source geometry is.
    indexed, known = {}, set()
    for h in records:
        mounts = {m['id']:m for m in h.get('weaponMounts', [])}
        systems = list(h['scs']['systems'])
        for key, tracks in h.get('smallCraftDamageTracks', {}).items():
            if key != 'ordinaryShuttles': continue  # other track layouts require review
            for i, track in enumerate(tracks):
                systems.append({'id':key+':'+str(i+1), 'kind':'shuttle', 'boxes':len(track), 'damageBoxes':track})
        require(len({s['id'] for s in systems}) == len(systems), 'Duplicate system ID')
        active, track_map, problems = set(), [], []
        for s in systems:
            boxes = s.get('damageBoxes', [])
            require(len(boxes) == s.get('boxes') and boxes, 'Incomplete registered track: '+s['id'])
            indices = []
            for b in boxes:
                r = rect(b['rect'])
                match = [i for i,c in enumerate(source) if max(abs(x-z) for x,z in zip(r,c)) <= .35]
                if len(match) != 1 or match[0] in active:
                    problems.append({'system':s['id'], 'cell':b.get('id'), 'rect':list(r), 'matches':match})
                    continue
                indices.append(match[0]); active.add(match[0])
            track_map.append({'id':s['id'], 'kind':s.get('kind'), 'section':s.get('section'), 'armour':s.get('armour'),
                              'iconValue':s.get('iconValue'), 'weapon':mounts.get(s['id']), 'sourceCells':sorted(indices), 'expectedCells':len(boxes)})
        indexed[h['id']] = (active, track_map, problems)
        known.update(active)
    unknown = set(range(len(source))) - known
    geometry_complete = not any(v[2] for v in indexed.values())
    known_types = sorted({m['weaponId'] for h in records for m in h.get('weaponMounts', [])})
    headings = {w:[t for t in items if norm(t['text']) == norm(w)] for w in known_types}
    card_frames = frames(drawings)
    card_regions = {}
    for w in known_types:
        choices = []
        for frame in card_frames:
            box = tuple(frame)
            if not any(contains(box, t['rect'], .8) for t in headings[w]): continue
            if any(contains(box, t['rect'], .8) for other in known_types if other != w for t in headings[other]): continue
            row = [t['text'] for t in items if contains(box, t['rect'], .8)]
            if any(re.match(r'^Damage\s*:', t, re.I) for t in row) and any(re.match(r'^Rate of Fire\s*:', t, re.I) for t in row):
                choices.append(box)
        minimal = [a for a in set(choices) if not any(a != b and contains(a,b) for b in choices)]
        card_regions[w] = list(minimal[0]) if len(minimal) == 1 else None

    # Same-width digits can retain their original glyph origins. A full service
    # range, resized labels and unknown fonts remain explicit review items.
    def numeric_edit(pattern, old, new):
        if old == new: return None
        hits = []
        for block in page.get_text('rawdict')['blocks']:
            for line in block.get('lines', []):
                cs = [(c,s) for s in line['spans'] for c in s.get('chars', [])]
                t = ''.join(c['c'] for c,s in cs)
                m = re.fullmatch(pattern, t.strip())
                if not m or int(m[1]) != old or any(contains(p['rect'],line['bbox'],1) for p in panels): continue
                n = len(m[1]); digits = [v for v in cs if v[0]['c'].strip()][-n:]
                if len(str(new)) != n or ''.join(c['c'] for c,s in digits) != m[1]: continue
                if any(norm(s['font']) not in ('city medium','city') for c,s in digits): continue
                size = digits[0][1]['size']; y = digits[0][0]['origin'][1]
                if any(abs(s['size']-size) > .001 or abs(c['origin'][1]-y) > .001 for c,s in digits): continue
                r = bounds([tuple(c['bbox']) for c,s in digits], .1)
                hits.append({'rect':list(r), 'text':str(new), 'x':[c['origin'][0] for c,s in digits], 'y':y, 'size':size, 'font':'City', 'evidence':'Original positioned numeric field: '+t.strip()})
        return hits[0] if len(hits) == 1 else None

    # Explicit source vocabulary; no fuzzy selection of a neighbouring system.
    rating_aliases = {'retro thrust':['forward_port_thrust','forward_starboard_thrust'],
        'main thrust':['aft_port_thrust','aft_centre_thrust','aft_center_thrust','aft_starboard_thrust'],
        'center main thrust':['aft_centre_thrust','aft_center_thrust'], 'centre main thrust':['aft_centre_thrust','aft_center_thrust'],
        'port strb main thrust':['aft_port_thrust','aft_starboard_thrust'], 'port stb main thrust':['aft_port_thrust','aft_starboard_thrust'],
        'port stb thrust':['port_thrust','starboard_thrust'], 'port strb thrust':['port_thrust','starboard_thrust'],
        'jump drive':['jump_aft','jump_drive'], 'jump engine':['jump_aft','jump_drive']}
    result = []
    for index,h in enumerate(records):
        active, tracks, problems = indexed[h['id']]
        before, prior_tracks, _ = indexed[records[max(0,index-1)]['id']]
        inactive = known-active
        chain, issues = dependencies(year(h))
        if any(y not in {year(v) for v in records} for y in chain): issues.append('An included refit has no supplied registered configuration')
        if index and len(by_year[year(h)]) == 1 and by_year[year(h)][0].get('pointValue') != h['combatPoints']:
            issues.append('Printed refit points missing or differ from registered points')
        if not geometry_complete: issues.append('At least one family record has missing, ambiguous or reused source cells; all automatic erases withheld')
        if unknown: issues.append('Unassigned source squares require ownership review; preserved')
        if any(k != 'ordinaryShuttles' for k in h.get('smallCraftDamageTracks', {})):
            issues.append('Additional small-craft track layouts require separate review')
        edits, labels, panel_actions, blocked = [], [], [], []

        def propose(r, evidence, kind):
            r = rect(r)
            touched = {i for i,c in enumerate(source) if overlaps(r,c)}
            if (not geometry_complete or touched & (active|unknown) or any(not contains(r,source[i],.01) for i in touched)
                    or any(overlaps(r,e['rect']) for e in edits)):
                blocked.append({'kind':kind,'rect':list(r),'evidence':evidence,'reason':'Geometry conflict or unverified family ownership'})
                return False
            edits.append({'rect':list(r),'evidence':evidence,'kind':kind})
            return True

        for p in panels:
            r = rect(p['rect']); pc = {i for i,c in enumerate(source) if contains(r,c,.35)}
            used = pc & active
            selected = p.get('year') in chain
            action = {'year':p.get('year'),'rect':list(r),'activeCells':len(used),'sourceCells':len(pc),
                      'included':selected,'bounded':p.get('bounded',False),'instructions':p.get('instructions',[]),'action':'review'}
            if p.get('year') is None or not p.get('bounded'):
                issues.append('Undated or unbounded refit panel requires manual isolation')
            elif not selected and used:
                issues.append('Active cells in a panel outside the explicit dependency chain: '+str(p['year']))
            elif not selected and not used and p['year'] != year(base):
                if propose(r,'Inactive printed refit panel: '+p['title'],'inactive-panel'): action['action']='erase-candidate'
            elif selected:
                action['action']='retain-active-diagram'
                action['instructionTextRegions']=[t['rect'] for t in p.get('headerEvidence',[])] + [t['rect'] for op in p.get('instructions',[]) for t in op.get('evidence',[])]
                action['pointTextRegions']=[t['rect'] for t in p.get('pointEvidence',[])]
            panel_actions.append(action)
        # Damage-only envelope: icon, mount number, arc and obscured hull fill
        # must be extended/restored during review.
        for _, family_tracks, _ in indexed.values():
            for tr in family_tracks:
                ids=set(tr['sourceCells'])
                if not ids or not ids <= inactive: continue
                remaining=[source[i] for i in sorted(ids) if not any(contains(e['rect'],source[i],.01) for e in edits)]
                if remaining: propose(bounds(remaining,.25),'Inactive source track '+tr['id'],'damage-track-only')
        wanted = {m['weaponId'] for m in h.get('weaponMounts', [])}
        card_actions = []
        for w in known_types:
            box = card_regions[w]
            action = {'weaponId':w,'active':w in wanted,'headingEvidence':headings[w],'cardRect':box,'action':'retain' if w in wanted else 'review-remove'}
            if w not in wanted and box and propose(box,'Inactive printed weapon card: '+w,'weapon-card'): action['action']='erase-candidate'
            card_actions.append(action)
        num = [numeric_edit(r'In[- ]Service(?: Date)?:\s*(\d+)',year(base),year(h)),numeric_edit(r'Point Value:\s*(\d+)',base['combatPoints'],h['combatPoints'])]
        num = [v for v in num if v]
        if num:
            regions = [tuple(v['rect']) for v in num]
            if len(regions)==2 and overlaps(*regions): regions=[bounds(regions)]
            for r in regions:
                if propose(r,'Replace source service/point digits at their original origins','numeric-field'):
                    labels.extend(v for v in num if contains(r,v['rect'],.001))
        ratings = []
        mounts = {m['id']:m for m in h.get('weaponMounts',[])}
        for t in tables:
            for row in t.get('rows',[]):
                name=norm(row['label']); entry=row.get('valuesByYear',{}).get(str(year(h)))
                if row['kind']=='sensor-rating':
                    candidates=[tr for tr in tracks if tr['id']=='sensors']
                    values=[h.get('sensorStrength')]
                else:
                    aliases=list(rating_aliases.get(name,[]))
                    # Explicit printed main-thrust vocabulary for split banks.
                    if name in ('port stb main thrust','port strb main thrust'):
                        aliases+=['aft_outer_port_thrust','aft_outer_starboard_thrust']
                    if name=='main thrust':
                        aliases += [tr['id'] for tr in tracks if re.fullmatch(r'aft_thrust_\d+',tr['id'])]
                    candidates=[tr for tr in tracks if tr['id'] in aliases or norm(tr['id'])==name or (tr['id'] in mounts and norm(mounts[tr['id']]['weaponId'])==name)]
                    values=[tr['armour'] for tr in candidates]
                matched=bool(entry and candidates and values and all(v==entry['value'] for v in values))
                ratings.append({'printedRow':row,'tableRect':t['rect'],'selectedEvidence':entry,
                    'targetSystems':[tr['id'] for tr in candidates],'registeredValues':values,
                    'status':'value-match-position-review' if matched else 'unresolved-value-or-system','labelPosition':None})
        removed = {i for i,c in enumerate(source) if any(contains(e['rect'],c,.01) for e in edits)}
        previous_mounts = {m['id']:m for m in records[max(0,index-1)].get('weaponMounts',[])}
        changes = [{'id':k,'before':previous_mounts.get(k),'after':mounts.get(k)} for k in sorted(previous_mounts.keys()|mounts.keys()) if previous_mounts.get(k)!=mounts.get(k)]
        retained_mounts = sorted(k for k in mounts.keys()&previous_mounts.keys() if mounts[k]==previous_mounts[k])
        review = issues + ['Verify full retired icon, arc and number regions and restore any obscured hull paths.',
            'Review active-panel headings, recognition key, card layout and hit-chart alternatives.',
            'Place dated rating glyphs using original font and geometry; verify full service period and points.',
            'Render static/live art and independently review before issuing approval fingerprints.']
        result.append({'id':h['id'],'year':year(h),'previousId':records[max(0,index-1)]['id'], 'printedDependencies':chain,
            'geometry':{'registeredCells':sum(t['expectedCells'] for t in tracks),'matchedCells':len(active),'unmatched':problems,
                'inactiveKnownCells':len(inactive),'proposedRemovedCells':len(inactive&removed),'unassignedSourceCells':len(unknown),
                'introducedSincePrevious':len(active-before),'retiredSincePrevious':len(before-active)},
            'activeTracks':tracks,'mountChanges':changes,'retainedMountIds':retained_mounts,'panelActions':panel_actions,
            'weaponCards':card_actions,'ratingCandidates':ratings,'blockedRegions':blocked,'reviewItems':review,
            'candidateRecipe':{'candidateOnly':True,'sourceSha256':digest,'baseId':base['id'],'targetId':h['id'],
                'year':year(h),'points':h['combatPoints'],'erase':edits,'copy':[],'labels':labels,
                'expectedUnassignedSourceSquares':len(source)-len(removed)-len(active)}})
    return {'status':'unreviewed-automatic-candidates','sourceSha256':digest,'baseId':base['id'],
        'sourceCells':len(source),'unassignedSourceCells':[list(source[i]) for i in sorted(unknown)],
        'registrationAllowed':False,'configurations':result}
