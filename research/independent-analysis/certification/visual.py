"""Render original pages and in-game schematics independently. No network."""
import json,sys,hashlib,subprocess,re,os
from collections import Counter,defaultdict
from pathlib import Path
import fitz,numpy as np
from raster import render_svg
from scipy.ndimage import minimum_filter
from multiprocessing import Pool

here=Path(__file__).resolve().parent
base=here.parent
repo=base.parents[1]
archive=Path(sys.argv[1])
def read(name):return json.loads((base/name).read_bytes())
def rows(name):return list(map(json.loads,(base/'baseline-v1'/name).read_text().splitlines()))
H={x['id']:x for x in read('datasets/hulls-resolved.json')}
F={x['id']:x['sha256'] for x in rows('sources.jsonl')}
F['local:constellation.pdf']=read('baseline-v1/custom.json')['federation-constellation-v4-2e-st']['sha256']
review={x['id']:x for x in read('vector-review/summary.json')}
def digest(b):return hashlib.sha256(b).hexdigest()
def render(page):
    p=page.get_pixmap(matrix=fitz.Matrix(2,2),colorspace=fitz.csGRAY)
    return np.frombuffer(p.samples,dtype=np.uint8).reshape(p.height,p.width)
def one(rec):
    i=rec['id'];h=H[i];fid=rec['file'];sha=F[fid]
    filename=next(archive/n for n in (fid,sha,sha+'.pdf') if (archive/n).exists())
    assert digest(filename.read_bytes())==sha
    pdf=fitz.open(filename,filetype='pdf');p=pdf[rec['page']-1]
    path='public'+(h.get('scsImage') or '/images/'+'-'.join(i.split('-')[1:3])+'-schematic.svg')
    raw=subprocess.check_output(['git','show','8d532110a20ac4bd69d88542ae8509d1fa4b1909:'+path],cwd=repo)
    # Reference PDFs and candidate schematics use different renderers.
    a=render(p);b=render_svg(raw)
    offset=review.get(i,{}).get('translation') or [0,0]
    x,y=[round(2*k) for k in offset]
    canvas=np.full_like(b,255)
    X,Y=max(x,0),max(y,0)
    W=min(b.shape[1]-X,a.shape[1]+x-X);L=min(b.shape[0]-Y,a.shape[0]+y-Y)
    canvas[Y:Y+L,X:X+W]=a[Y-y:Y+L-y,X-x:X+W-x]
    # Report unmatched dark pixels in both directions with one raster pixel slack.
    A=canvas<128;B=b<128
    miss=A & (minimum_filter(b,3)>=128)
    extra=B & (minimum_filter(canvas,3)>=128)
    def crop(r):
        u,v,w,z=[round(n*2) for n in r]
        return np.s_[max(v,0):z,max(u,0):w]
    def compare(r):
        q=crop(r)
        return [int(z[q].sum()) for z in (A,B,miss,extra)]
    boxes=0;systems=[]
    for s in h['scs']['systems']:
        cells=s['damageBoxes'];boxes+=len(cells)
        u,v,w,z=zip(*(c['rect'] for c in cells))
        r=[min(u)-20,min(v)-20,max(w)+20,max(z)+20]
        ink=[0,0,0,0]
        for cell in cells:
            for n,k in enumerate(compare(cell['rect'])):
                if k:ink[n]+=1
        systems.append([s['id'],len(cells),*ink,*compare(r)])
    assert boxes==rec['boxes']
    # Reference text and positions used only to locate rendered regions.
    areas=[]
    for block in p.get_text('blocks'):
        if re.search(r'(?i)\b(hits?|ammo|ammunition|missiles?|torpedoes?|firing arc|defen[cs]e|hangar|turn cost|special notes|refit|sensors?|reactor)\b',block[4]):
            r=[round(k+offset[n%2],2) for n,k in enumerate(block[:4])]
            if r[0]<0 or r[1]<0 or r[2]>b.shape[1]/2 or r[3]>b.shape[0]/2:continue
            areas.append([r,*compare(r)])
    summary=dict(id=i,source=fid,page=rec['page'],svg=path,svgHash=digest(raw),shape=[a.shape,b.shape],offset=offset,
                 pixels=compare([0,0,b.shape[1]/2,b.shape[0]/2]),systems=systems,regions=areas)
    pdf.close()
    return summary
if __name__=='__main__':
    recs=rows('comparison.jsonl')
    with Pool(3) as pool:
        out=pool.map(one,recs,chunksize=1)
    assert len(out)==len(H)==283
    (here/'visual.jsonl').write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in out))
