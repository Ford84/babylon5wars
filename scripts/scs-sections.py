"""Printed structural section and d20 hit-location evidence. Drafts only."""
import re
from collections import defaultdict
import fitz

SECTIONS=('forward','aft','primary','port','starboard')
HEAD=re.compile(r'^(FORWARD|AFT|PRIMARY|SIDE|PORT|STARBOARD|SECTION) HITS$',re.I)


def norm(text):
    n=' '.join(re.sub(r'[^a-z0-9]+',' ',text.lower()).split())
    for a,b in [('lt ','light '),('hvy ','heavy '),('med ','medium '),('std ','standard ')]:
        if n.startswith(a):n=b+n[len(a):]
    return n


def complete_charts(items,positioned,text):
    """Supplement split text rows without replacing a conflicting complete chart."""
    result=dict(positioned)
    raw=list(re.finditer(r'(?im)^\s*(FORWARD|AFT|PRIMARY|SIDE|PORT|STARBOARD|SECTION) HITS[^\S\n]*$',text))
    counts=defaultdict(int)
    for h in raw:counts[h[1].lower()]+=1
    for i,h in enumerate(raw):
        key=h[1].lower();rows=[];printed=[]
        if counts[key]!=1:
            result[key]={'rows':[],'method':'incomplete-or-ambiguous','reason':'repeated printed chart heading'};continue
        block=text[h.end():raw[i+1].start() if i+1<len(raw) else len(text)]
        pos=0
        while rows==[] or rows[-1][1]<20:
            m=re.match(r'\s*(\d+)(?:\s*-\s*(\d+))?:\s*([^\n]+)',block[pos:])
            if not m:break
            lo,hi=int(m[1]),int(m[2] or m[1]);label=m[3].strip()
            if lo!=(rows[-1][1]+1 if rows else 1) or not lo<=hi<=20 or not re.search(r'[A-Za-z]',label) or ':' in label or HEAD.fullmatch(label):break
            rows.append([lo,hi,label]);printed.append(m[0]);pos+=m.end()
        prior=result.get(key,{})
        if not rows or rows[-1][1]!=20:
            result.setdefault(key,{'rows':rows,'method':'incomplete-or-ambiguous','evidence':printed})
            continue
        previous=prior.get('rows',[])
        if previous and previous!=rows[:len(previous)]:
            result[key]={'rows':previous,'method':'incomplete-or-ambiguous','reason':'positioned and sequential source text conflict','alternateRows':rows};continue
        if prior.get('method')!='positioned-text':result[key]={'rows':rows,'method':'sequential-text','evidence':printed}
    return result


def chart_complete(c):
    rows=c.get('rows',[])
    return c.get('method') in ('positioned-text','sequential-text') and bool(rows) and [i for lo,hi,_ in rows for i in range(lo,hi+1)]==list(range(1,21))


def boundaries(drawings,items,charts):
    """Only use explicit labelled divider strokes. Never assume side labels are sections."""
    labels={s:[t for t in items if t['text'].strip().lower()==s] for s in SECTIONS}
    labels={s:fitz.Rect(ts[0]['rect']) for s,ts in labels.items() if len(ts)==1}
    result={'labels':{s:list(r) for s,r in labels.items()},'dividers':{},'sideSections':any(k in charts for k in ('side','port','starboard'))}
    if 'primary' not in labels:return result
    p=labels['primary'];cx=(p.x0+p.x1)/2;cy=(p.y0+p.y1)/2
    horizontal=[];vertical=[]
    for d in drawings:
        it=d['items'];r=d['rect'];color=d.get('color')
        if len(it)!=1 or it[0][0]!='l' or not color or max(color)>.4 or (d.get('width') or 0)<.9:continue
        if r.height<.3 and r.width>=25:horizontal.append((r,d.get('seqno')))
        if r.width<.3 and r.height>=25:vertical.append((r,d.get('seqno')))
    def pick(options,key):
        options.sort(key=lambda q:q[0]);
        if options and options[0][0]<=12 and (len(options)==1 or options[1][0]-options[0][0]>1):
            _,r,seq=options[0];result['dividers'][key]={'rect':list(r),'sourcePath':seq}
    for s in ('forward','aft'):
        if s not in labels:continue
        l=labels[s];ly=(l.y0+l.y1)/2
        if (s=='forward' and ly>=cy) or (s=='aft' and ly<=cy):continue
        options=[]
        for r,seq in horizontal:
            y=r.y0
            if not min(ly,cy)<y<max(ly,cy) or not r.x0<=cx<=r.x1:continue
            gap=min(abs(y-l.y0),abs(y-l.y1),abs(y-p.y0),abs(y-p.y1))
            options.append((gap,r,seq))
        pick(options,s)
    if result['sideSections']:
        for s in ('port','starboard'):
            if s not in labels:continue
            l=labels[s];lx=(l.x0+l.x1)/2;ly=(l.y0+l.y1)/2
            if (s=='port' and lx>=cx) or (s=='starboard' and lx<=cx):continue
            options=[]
            for r,seq in vertical:
                if not min(lx,cx)<r.x0<max(lx,cx) or not r.y0<=ly<=r.y1:continue
                gap=min(abs(r.x0-l.x0),abs(r.x0-l.x1));options.append((gap,r,seq))
            pick(options,s)
    return result


def geometry_section(c,b):
    """Cells must all fall on one side of each relevant printed divider."""
    cells=c['cells'];d=b['dividers']
    if not cells:return None
    x,X=min(r[0] for r in cells),max(r[2] for r in cells);y,Y=min(r[1] for r in cells),max(r[3] for r in cells)
    f=d.get('forward',{}).get('rect');a=d.get('aft',{}).get('rect')
    if f and Y<f[1]-.2:return 'forward'
    if a and y>a[1]+.2:return 'aft'
    if not (f and a and y>f[1]+.2 and Y<a[1]-.2):return None
    if not b['sideSections']:return 'primary'
    l=d.get('port',{}).get('rect');r=d.get('starboard',{}).get('rect')
    if l and X<l[0]-.2:return 'port'
    if r and x>r[0]+.2:return 'starboard'
    if l and r and x>l[0]+.2 and X<r[0]-.2:return 'primary'
    return None


def row_matches(label,c):
    n=norm(label);kind=c['kind'];names={norm(s) for s in c.get('labels',[])}
    if n in ('primary hit','primary hits'):return False
    aliases={'structure':('structure','struct'),'thruster':('thruster','thrust','retro thrust','main thrust','port stb thrust','port starboard thrust','port stb retro thrust','side thrust'),'command':('c c','command','command control'),'sensor':('sensor','sensors'),'engine':('engine',),'reactor':('reactor',),'hangar':('hangar',),'jump-engine':('jump engine','jump drive')}
    if kind=='weapon':return n in names
    if kind=='structure':return bool(re.fullmatch(r'(?:(?:forward|aft|primary|port|starboard|port stb|side|section) )?(?:struct|structure)',n))
    if kind=='hangar':return bool(re.fullmatch(r'(?:(?:forward|aft|primary|port|starboard|port stb|side) )?hangar',n))
    return n in aliases.get(kind,()) or (kind not in aliases and kind!='unclassified' and n in names)


def assign_sections(components,charts,items,drawings):
    headings={h[1].lower() for t in items if (h:=HEAD.fullmatch(t['text']))}
    b=boundaries(drawings,items,{**dict.fromkeys(headings,{}),**charts});results=[]
    # Include every printed chart; a missing/incomplete one is not negative evidence.
    all_complete=bool(headings) and all(chart_complete(charts.get(k,{})) for k in headings|set(charts))
    for i,c in enumerate(components):
        geometry=geometry_section(c,b);hits=[]
        cells=c['cells'];crossing=False
        if cells:
            x,X=min(r[0] for r in cells),max(r[2] for r in cells)
            y,Y=min(r[1] for r in cells),max(r[3] for r in cells)
            for key,divider in b['dividers'].items():
                r=divider['rect']
                if key in ('forward','aft') and y<r[1]-.2<Y:crossing=True
                if key in ('port','starboard') and geometry not in ('forward','aft') and x<r[0]-.2<X:crossing=True
        for key,ch in charts.items():
            if not chart_complete(ch):continue
            for lo,hi,label in ch['rows']:
                if row_matches(label,c):hits.append({'chart':key,'rolls':[lo,hi],'label':label})
        allowed={s for h in hits for s in (('port','starboard') if h['chart']=='side' else (h['chart'],)) if s in SECTIONS}
        chosen=None;method=None
        if geometry in allowed:chosen=geometry;method='labelled-divider-and-hit-chart'
        elif geometry is None and not crossing and len(allowed)==1 and all_complete:
            chosen=next(iter(allowed));method='unique-complete-hit-chart'
        # A conflict between the chart and physical divider is not resolved by priority.
        reasons=[]
        if not chosen:reasons.append('geometry-chart-conflict' if geometry and allowed else 'crosses-printed-divider' if crossing else 'no-unique-section-evidence')
        results.append({'componentIndex':i,'sectionCandidate':chosen,'method':method,'geometryCandidate':geometry,'chartCandidates':hits,'reviewRequired':reasons,'verified':False})
    links=[]
    for key,ch in charts.items():
        for lo,hi,label in ch.get('rows',[]):
            if norm(label) in ('primary hit','primary hits'):
                links.append({'chart':key,'rolls':[lo,hi],'label':label,'redirectCandidate':'primary','componentIndices':[],'status':'redirect-review'});continue
            eligible=('port','starboard') if key=='side' else (key,)
            indices=[r['componentIndex'] for r in results if r['sectionCandidate'] in eligible and row_matches(label,components[r['componentIndex']])]
            unresolved=[r['componentIndex'] for r in results if r['sectionCandidate'] is None and row_matches(label,components[r['componentIndex']])]
            by_section={section:[i for i in indices if results[i]['sectionCandidate']==section] for section in eligible}
            competing=[other for _,_,other in ch.get('rows',[]) if norm(other)!=norm(label) and any(row_matches(other,components[i]) for i in indices)]
            # A shared side table must retain both sides. Multiple thruster/weapon
            # labels that match the same component require an additional discriminator.
            ready=chart_complete(ch) and all(by_section.values()) and not unresolved and not competing
            links.append({'chart':key,'rolls':[lo,hi],'label':label,'componentIndices':indices,'componentIndicesBySection':by_section,'unresolvedComponentIndices':unresolved,'competingLabels':competing,'status':'candidate' if ready else 'review'})
    return {'boundaries':b,'components':results,'hitLocationCandidates':links,'allPrintedChartsComplete':all_complete}


def compare_sections(components,section_report,profiles):
    out=[]
    for h in profiles:
        for s in h.get('scs',{}).get('systems',[]):
            if s.get('verified') is not True:continue
            cells=[b['rect'] for b in s.get('damageBoxes',[]) if len(b.get('rect',[]))==4]
            if not cells:continue
            matches=[]
            for i,c in enumerate(components):
                remaining=list(c['cells'])
                if len(remaining)!=len(cells):continue
                for r in cells:
                    found=[j for j,q in enumerate(remaining) if max(abs(a-b) for a,b in zip(r,q))<=.35]
                    if len(found)!=1:break
                    remaining.pop(found[0])
                if not remaining:matches.append(i)
            e=section_report['components'][matches[0]] if len(matches)==1 else {}
            proposed=e.get('sectionCandidate');actual=s.get('section')
            out.append({'hull':h['id'],'system':s['id'],'registeredSection':actual,'sourceCandidate':proposed,'status':'review' if not proposed or not actual else 'match' if proposed==actual else 'review-difference','evidence':e})
    return out
