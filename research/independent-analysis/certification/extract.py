"""Second reading of PDF paths, badges and tables. Cache only in a private directory."""
from inspect_fields import *
def read_page(r):
    i=r['id'];sha=F[r['file']]
    p=next(archive/n for n in (r['file'],sha,sha+'.pdf') if (archive/n).exists())
    assert digest(p.read_bytes())==sha
    doc=fitz.open(p,filetype='pdf');page=doc[r['page']-1]
    dx,dy=review.get(i,{}).get('translation') or (0,0)
    nums=[]
    for block in page.get_text('dict')['blocks']:
        for line in block.get('lines',[]):
            for s in line['spans']:
                t=s['text'].strip()
                if s['font']=='EngraversGothicBT' and re.fullmatch('[P-Y]',t):t=str(ord(t)-80)
                if re.fullmatch('[0-9]{1,2}',t):
                    a,b,c,d=s['bbox'];nums.append(((a+c)/2,(b+d)/2,int(t)))
    words=page.get_text('words')
    nums.extend(((x+u)/2,(y+v)/2,int(w)) for x,y,u,v,w,*_ in words if re.fullmatch('[0-9]{1,2}',w))
    circles=set();sectors=set();patterns=Counter()
    for m in page.get_cdrawings():
        a,b,c,d=m['rect'];w=c-a;l=d-b;items=m['items']
        typ=''.join(z[0] for z in items)
        if 8<w<20 and abs(w-l)<.7 and typ=='cccc':
            n={n for x,y,n in nums if a<x<c and b<y<d}
            if len(n)==1:circles.add(((a+c)/2+dx,(b+d)/2+dy,n.pop()))
        col=m.get('fill')
        if not col or not .1<col[0]<.65 or not 5<=max(w,l)<=29 or 'c' not in typ:continue
        patterns[typ]+=1
        lines=[z for z in items if z[0]=='l']
        curves=[z for z in items if z[0]=='c']
        if len(lines)==2:
            pts=[p for p in lines[0][1:] if any(hypot(p[0]-q[0],p[1]-q[1])<.5 for q in lines[1][1:])]
            if len(pts)!=1:continue
            x,y=pts[0]
        elif len(lines)==1:
            x,y=lines[0][1]
        elif typ=='cccc' and abs(w-l)<.6:
            sectors.add(((a+c)/2+dx,(b+d)/2+dy,0,360));continue
        else:continue
        def angle(pt):return degrees(atan2(pt[0]-x,y-pt[1]))%360
        u,v=angle(curves[0][1]),angle(curves[-1][-1])
        mid=angle(np.average(curves[len(curves)//2][1:],axis=0,weights=[1,3,3,1]))
        if (mid-u)%360>(v-u)%360:u,v=v,u
        sectors.add((x+dx,y+dy,u,(v-u)%360))
    return i,[sorted(circles),sorted(sectors),page.get_text(),patterns,[z[:5] for z in words if z[0]<165]]
if __name__=='__main__':
    with Pool(4) as pool:data=dict(pool.map(read_page,rows('comparison.jsonl'),chunksize=1))
    Path(sys.argv[2]).write_text(json.dumps(data))
