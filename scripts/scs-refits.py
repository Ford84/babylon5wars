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
        title=h['title']['text'];year=DATED.match(title);head=' '.join(t['text'] for t in items if inside(t['rect'],r,3.5));includes=re.findall(r'(?i)includes\s+('+YEAR+r')\s*refit',head)
        points=[(int(m[1]),t) for t in body if (m:=re.fullmatch(r'Point Value:\s*(\d+)',t['text'],re.I))]
        service=[(int(m[1]),t) for t in body if (m:=re.fullmatch(r'In[- ]Service Date:\s*('+YEAR+r')',t['text'],re.I))]
        ops=replacements(body)
        result.append({'title':title,'year':int(year[1]) if year else None,'includesYears':[int(v) for v in includes],'pointValue':points[0][0] if len(points)==1 else None,'pointEvidence':[t for _,t in points],'serviceYear':service[0][0] if len(service)==1 else None,'rect':list(region),'bounded':frame is not None,'headerEvidence':h['headerText'],'instructions':ops,'positionedText':body,'verified':False})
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
