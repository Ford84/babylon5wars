"""Independent visual and textual checks. Candidate readings cannot certify ambiguous labels."""
from visual import *
from math import hypot, degrees, atan2
from scipy.spatial import cKDTree
from scipy.optimize import linear_sum_assignment

def delta(a,b):return abs((a-b+180)%360-180)
def check(r):
    i=r['id'];h=H[i]
    sha=F[r['file']]
    p=next(archive/n for n in (r['file'],sha,sha+'.pdf') if (archive/n).exists())
    assert digest(p.read_bytes())==sha
    doc=fitz.open(p,filetype='pdf');page=doc[r['page']-1]
    text=page.get_text().replace('–','-').replace('−','-')
    words=page.get_text('words')
    dx,dy=review.get(i,{}).get('translation') or (0,0)
    draws=page.get_cdrawings()
    numbers=[((x+u)/2,(y+v)/2,int(w)) for x,y,u,v,w,*_ in words if re.fullmatch('[0-9]{1,2}',w)]
    circles=[];sectors=[]
    for m in draws:
        a,b,c,d=m['rect'];w=c-a;l=d-b
        items=m['items']
        if 9<w<19 and abs(w-l)<.65 and len(items)==4 and all(z[0]=='c' for z in items):
            n=[n for x,y,n in numbers if a<x<c and b<y<d]
            if len(n)==1:circles.append(((a+c)/2+dx,(b+d)/2+dy,n[0]))
        colour=m.get('fill')
        if not colour or not .25<colour[0]<.65 or not 6<=max(w,l)<=28:continue
        lines=[z for z in items if z[0]=='l']
        if len(lines)!=2 or not any(z[0]=='c' for z in items):continue
        x1,x2=lines
        junction=[p for p in x1[1:] if any(hypot(p[0]-q[0],p[1]-q[1])<.4 for q in x2[1:])]
        if len(junction)!=1:continue
        x,y=junction[0]
        ends=[p for z in lines for p in z[1:] if hypot(x-p[0],y-p[1])>3]
        if len(ends)!=2:continue
        angles=[degrees(atan2(u-x,y-v))%360 for u,v in ends]
        sectors.append((x+dx,y+dy,angles))
    systems=h['scs']['systems'];mounts={m['id']:m for m in h['weaponMounts']}
    bounds={}
    for s in systems:
        u,v,w,z=zip(*(b['rect'] for b in s['damageBoxes']))
        bounds[s['id']]=(min(u),min(v),max(w),max(z))
    def assign(points,ids,limit):
        if not points or not ids:return {}
        def dist(k,p):
            a,b,c,d=bounds[k];x,y=p[:2]
            return hypot(max(0,a-x,x-c),max(0,b-y,y-d))
        D=np.array([[dist(k,p) for p in points] for k in ids])
        ii,jj=linear_sum_assignment(np.minimum(D,limit+1))
        return {ids[u]:points[v] for u,v in zip(ii,jj) if D[u,v]<=limit}
    badges=assign(circles,list(bounds),24)
    arcs=assign(sectors,list(mounts),52)
    armour={};sector={};internal=[]
    for s in systems:
        k=s['id']
        if k in badges:
            armour[k]=badges[k][2]
        if k in mounts:
            m=mounts[k];ar=m['arc']
            if m['section']!=s['section'] or m['armour']!=s['armour'] or m['damageBoxes']!=len(s['damageBoxes']) or s.get('weaponCardId')!=m['weaponId']:internal.append(k)
            if k in arcs:
                # An independent pair of boundary rays, unordered. Does not select the shaded side.
                u,v=arcs[k][-1]
                err=min(max(delta(u,ar['start']),delta(v,ar['end'])),max(delta(v,ar['start']),delta(u,ar['end'])))
                sector[k]=[round(u,1),round(v,1),round(err,1)]
    checks={}
    def record(k,observed,expected):
        checks[k]='equal' if observed==expected else ['review',observed]
    for key,pattern in [('turnCost','Turn Cost'),('turnDelay','Turn Delay')]:
        vals=re.findall(r'(?i)'+pattern+r'\s+((?:\d+\s+){11}\d+)\b',text)
        if len(vals)==1:record(key,list(map(int,vals[0].split())),h[key])
    for k,pat in [('fighters','Fighters?'),('shuttles','Shuttles?')]:
        matches=re.findall(r'(?im)^\s*(\d+)\s+'+pat+r'\b',text)
        if len(matches)==1:record(k,int(matches[0]),h['hangar'].get(k))
    for k,pat in [('forward','Fwd/Aft'),('port','Stb/Port')]:
        f=re.search(pat+r' Defen[cs]e:\s*(\d+)(?:[ \t]*\((\d+)\))?',text,re.I)
        if f:
            record(k,int(f[1]),h['defence'].get(k))
            if f[2]:checks[k+'Protected']=['printed',int(f[2])]
    for k,pat in [('engineEfficiency','Engine Efficiency'),('pivotCost','Pivot Cost'),('rollCost','Roll Cost')]:
        f=re.search(pat+r':\s*(\d+)[ \t]*[+/][ \t]*(\d+)',text,re.I)
        if f:
            expected=h.get(k)
            if isinstance(expected,dict):expected=[expected.get('power'),expected.get('thrust')]
            record(k,[int(f[1]),int(f[2])],expected)
    # Keep ambiguous hit tables open. Only section-specific complete sequences qualify.
    charts={}
    for name,chart in h['hitCharts'].items():
        target=[(u,v) for u,v,*_ in chart]
        title=name.upper().replace('_',' ')
        labels=[title]+(['SIDE'] if title in ('PORT','STARBOARD') else [])
        blocks=[b for label in labels for b in re.findall(r'(?im)^\s*'+label+r' HITS\s*\n((?:[ \t]*\d+[^\n]*\n)+)',text)]
        intervals=[[(int(u),int(v or u)) for u,v in re.findall(r'(?m)^\s*(\d+)(?:-(\d+))?\s*:',b)] for b in blocks]
        charts[name]='ranges' if target in intervals else 'review'
    return dict(id=i,fields=checks,armour=armour,rays=sector,chart=charts,mountReview=internal)
if __name__=='__main__':
    with Pool(3) as pool:out=pool.map(check,rows('comparison.jsonl'),chunksize=1)
    (here/'fields.jsonl').write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in out))
