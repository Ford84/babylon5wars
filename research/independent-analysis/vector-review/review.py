"""Replay the 47 incomplete R1 vector comparisons, preserving the original screen."""
import fitz, json, sys, hashlib, subprocess, csv
from collections import defaultdict, Counter
from pathlib import Path

here=Path(__file__).resolve().parent
root=here.parents[2]
baseline=here.parent/'baseline-v1'
archive=Path(sys.argv[1])
def rows(name):
    return map(json.loads,(baseline/(name+'.jsonl')).read_text().splitlines())
H={h['id']:h for h in json.loads((here.parent/'datasets/hulls-resolved.json').read_bytes())}
F={x['id']:x['sha256'] for x in rows('sources')}
F['local:constellation.pdf']=json.loads((baseline/'custom.json').read_text())['federation-constellation-v4-2e-st']['sha256']
# Display coordinates minus PDF coordinates. First copy for repeated identical panels.
panels={'lupa-escort':(-120.6,-123.2),'lupa-matter':(104.6,145.6),
        'lupa-particle':(-120.6,145.6),'lupa-plasma':(104.6,-123.2),
        'legion-a':(95,150),'legion-b':(95,-132),
        'light-transport-armed':(90,-120),'light-transport-v1':(90,80)}
aliases={'centauri-primus-varla-prido':'varla-prido-v2',
         'centauri-mograth-churio':'mograth-churio-v2',
         'centauri-ventrus-v1-2e-v6-2007':'ventrus-refit-v1',
         'centauri-kendari-v3-2e-wcr-1966':'kendari-refit-v3',
         'confederation-constellation-v1-2e-st':'confederation-constellation-v1'}
def artwork(i):
    for stem in [aliases.get(i,i),i+'-v1',i.rsplit('-v',1)[0]+'-v1']:
        path='public/images/'+stem+'-schematic.svg'
        if (root/path).exists():return path,(root/path).read_bytes()
        test=subprocess.run(['git','-C',root,'show','HEAD:'+path],capture_output=True)
        if not test.returncode:return path,test.stdout
    raise ValueError(i)
class Index:
    def __init__(self,page):
        self.rects=defaultdict(dict)
        for m in page.get_cdrawings():
            self.add(m['rect'],'drawing')
            for item in m['items']:
                if item[0]=='re': self.add(item[1],'subpath')
    def add(self,r,kind):
        self.rects[round(r[0]),round(r[1])].setdefault(tuple(r),kind)
    def find(self,a,kind=None):
        x,y=map(round,a[:2])
        choices=[(max(abs(u-v) for u,v in zip(a,r)),r) for j in range(x-1,x+2)
                 for k in range(y-1,y+2) for r,t in self.rects[j,k].items() if not kind or t==kind]
        if choices:
            err,r=min(choices)
            if err<=.12:return r
def grid(page,a):
    assert a==[240.75,601.75,247.5,608.5]
    pix=page.get_pixmap(matrix=fitz.Matrix(8,8),clip=fitz.Rect(a)+(-2,-2,2,2),colorspace=fitz.csGRAY)
    def dark(x,y):return pix.pixel(round(x*8)-pix.x,round(y*8)-pix.y)[0]<100
    x,y,X,Y=a
    for j in range(1,10):
        u=x+(X-x)*j/10
        v=y+(Y-y)*j/10
        assert dark(x,v) and dark(X,v) and dark(u,y) and dark(u,Y)
    assert not dark((x+X)/2,(y+Y)/2)
results=[]
details=[]
for old in rows('comparison'):
    if old['boxes']==old['boundsFound']:continue
    i=old['id']
    sha=F[old['file']]
    path=next(p for p in (archive/old['file'],archive/sha,archive/(sha+'.pdf')) if p.is_file())
    assert hashlib.sha256(path.read_bytes()).hexdigest()==sha
    doc=fitz.open(path)
    page=doc[old['page']-1]
    pdf=Index(page)
    offset=next((v for k,v in panels.items() if i.startswith('centauri-'+k)),None)
    count=Counter()
    used=set()
    cells=set()
    art=None
    svgpath=svgsha=''
    for system in H[i]['scs']['systems']:
        for b in system['damageBoxes']:
            a=b['rect']
            assert tuple(a) not in cells
            cells.add(tuple(a))
            r=pdf.find(a,'drawing')
            method='original'
            if not r:
                method='component rectangle'
                r=pdf.find(a,'subpath')
            if not r and offset:
                method='translated panel'
                r=pdf.find([v-offset[j%2] for j,v in enumerate(a)])
                assert r,i
            if not r and i=='vorlon-planet-killer-v2-2e-sf':
                assert system['id']=='power_capacitor'
                grid(page,a)
                method='rendered grid'
                r=tuple(a)
            if not r:
                if art is None:
                    svgpath,raw=artwork(i)
                    svgsha=hashlib.sha256(raw).hexdigest()
                    svg=fitz.open(stream=raw,filetype='svg')
                    art=Index(svg[0])
                method='schematic only'
                r=art.find(a)
            assert r,(i,b)
            key=(method=='schematic only',r)
            assert key not in used,(i,b)
            used.add(key)
            count[method]+=1
            if method!='original': details.append((i,system['id'],b['id'],method))
    assert count['original']==old['boundsFound'] and len(used)==old['boxes'],i
    results.append(dict(id=i,boxes=len(used),counts=dict(count),translation=offset,schematic=svgpath,sha256=svgsha))
    if art:
        matched={art.find(a) for a in cells}
        results[-1]["wholeSchematicMatches"]=len(matched-{None})
        assert None not in matched and len(matched)==len(cells),i
        svg.close()
    doc.close()
assert len(results)==47 and len(details)==5489
assert Counter(x[-1] for x in details)=={"component rectangle":3342,"translated panel":512,"rendered grid":1,"schematic only":1634}
print(Counter(x[-1] for x in details),Counter('schematic only' in r['counts'] for r in results))
(here/'summary.json').write_text(json.dumps(results,indent=2)+'\n')
with (here/'cells.csv').open('w',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['configuration','system','cell','evidence'])
    w.writerows(details)
