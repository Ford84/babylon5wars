"""Conservative source-vector comparison of SCS component selections."""
import collections, gzip, hashlib, importlib.util, io, json, math, re, sys
from pathlib import Path
import xml.etree.ElementTree as ET
from svgelements import SVG, Path as VPath, Shape, Arc, Move, Line, Close, CubicBezier, QuadraticBezier

import argparse
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2])
parser.add_argument('--output',type=Path,default=Path('unique-artwork-audit'))
args=parser.parse_args()
ROOT=args.root.resolve()
spec=importlib.util.spec_from_file_location('art',ROOT/'scripts/scs-catalogue/source-artwork.py')
art=importlib.util.module_from_spec(spec);spec.loader.exec_module(art);art.ROOT=ROOT
index=json.load(gzip.open(ROOT/'assets/scs-catalogue/source-index.json.gz'))
curated=json.loads((ROOT/'assets/scs-catalogue/catalogue.json').read_text())['entries']
reviews=json.loads((ROOT/'assets/scs-catalogue/component-artwork-reviews.json').read_text())['entries']
ls=importlib.util.spec_from_file_location('library',ROOT/'scripts/scs-catalogue/component-library.py')
library=importlib.util.module_from_spec(ls);ls.loader.exec_module(library)
S='{http://www.w3.org/2000/svg}'
blocked_tags={S+x for x in ('image','feImage','foreignObject','script')}
shape_tags={S+x for x in ('path','rect','circle','ellipse','line','polygon','polyline')}
def sha(obj):
 return hashlib.sha256(json.dumps(obj,separators=(',',':'),sort_keys=True).encode()).hexdigest()
def pt(p):return None if p is None else (p.x,p.y)
def shape_data(obj):
 p=VPath(obj);b=p.bbox()
 if not b:return None
 segs=[]
 for seg in p:
  if isinstance(seg,Move):v=('M',pt(seg.end))
  elif isinstance(seg,Close):v=('Z',)
  elif isinstance(seg,Line):v=('L',pt(seg.end))
  elif isinstance(seg,CubicBezier):v=('C',pt(seg.control1),pt(seg.control2),pt(seg.end))
  elif isinstance(seg,QuadraticBezier):v=('Q',pt(seg.control),pt(seg.end))
  elif isinstance(seg,Arc):v=('A',pt(seg.center),pt(seg.prx),pt(seg.pry),seg.sweep,pt(seg.end))
  else:raise ValueError(type(seg).__name__)
  segs.append(v)
 paint_keys=('fill-rule','fill-opacity','stroke-opacity','stroke-linecap',
             'stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset',
             'opacity','paint-order','vector-effect','visibility')
 style=(str(obj.fill),str(obj.stroke),float(obj.stroke_width or 0) if str(obj.stroke)!='None' else 0.0,
        tuple((k,str(obj.values.get(k,''))) for k in paint_keys))
 # Detect a single rectangular cell, independent of its starting corner.
 rect=(len(segs) in (5,6) and segs[0][0]=='M' and segs[-1][0]=='Z'
       and all(s[0]=='L' for s in segs[1:-1]))
 if rect:
  points=[v[1] for v in segs if v[0] in ('M','L')]
  rect=all(abs(x-b[0])<.02 or abs(x-b[2])<.02 for x,y in points) and all(abs(y-b[1])<.02 or abs(y-b[3])<.02 for x,y in points)
 return (tuple(b),segs,style,rect)
def inside(b,box,tol=.85):
 x,y,r,bt=b;X,Y,W,H=box
 return x>=X-tol and y>=Y-tol and r<=X+W+tol and bt<=Y+H+tol and r>=x and bt>=y and (r>x or bt>y)
def normalize(shapes):
 bounds=[s[0] for s in shapes]
 x=min(b[0] for b in bounds);y=min(b[1] for b in bounds)
 r=max(b[2] for b in bounds);bot=max(b[3] for b in bounds)
 cx=(x+r)/2;cy=(y+bot)/2;scale=max(r-x,bot-y)
 if scale<=0:raise ValueError('zero size')
 def pos(p,turn):
  if p is None:return None
  a=(p[0]-cx)/scale;b=(p[1]-cy)/scale
  for _ in range(turn):a,b=-b,a
  return (round(a,5),round(b,5))
 def serial(turn):
  out=[]
  for _,segs,style,_ in shapes:
   ss=[]
   for seg in segs:
    if seg[0]=='A':
     ss.append(('A',pos(seg[1],turn),pos(seg[2],turn),pos(seg[3],turn),round(seg[4],5),pos(seg[5],turn)))
    else:ss.append((seg[0],*(pos(p,turn) for p in seg[1:])))
   fill,stroke,sw,paint=style
   out.append(json.dumps([ss,fill,stroke,round(sw/scale,5),paint],separators=(',',':')))
  return sha(out)
 return min(serial(i) for i in range(4))
def source_data(path):
 tree=art.source_tree(path,index['sources'][path])
 nodes={n.get('id'):n for n in tree.iter() if n.get('id')}
 parent={child:n for n in tree.iter() for child in n}
 parsed=SVG.parse(io.BytesIO(ET.tostring(tree)),on_error='raise')
 objs={getattr(n,'id',None):n for n in parsed.elements() if getattr(n,'id',None)}
 return nodes,parent,objs
def main():
 groups=collections.defaultdict(list)
 for e in index['entries']+curated:
  if e.get('kind')=='ship-component':groups[e.get('source')].append(e)
 rows=[];errors=[]
 for path,entries in sorted(groups.items()):
  try:nodes,parent,objs=source_data(path)
  except Exception as ex:
   for e in entries:rows.append({'id':e['id'],'kind':e.get('systemKind'),'weaponId':e.get('weaponId'),'state':'source-parse-error'})
   errors.append([path,str(ex)[:200]]);continue
  shape_cache={}
  for e in entries:
   ident=e['id'];rev=reviews.get(ident,{})
   ids=rev.get('elements',e.get('elements',[]));box=rev.get('viewBox',e.get('viewBox'))
   row={'id':ident,'kind':e.get('systemKind'),'weaponId':e.get('weaponId'),'source':path,'state':'candidate'}
   if not ids or not box:row['state']='missing-selection';rows.append(row);continue
   try:
    library.require_vectors(art.extract(path,index['sources'][path],ids,box,rev.get('clip',e.get('clip',False))))
   except library.VectorRequired:
    row['state']='non-vector';rows.append(row);continue
   except (ValueError, OSError, ET.ParseError) as ex:
    row['state']='extraction-error';row['error']=str(ex)[:150];rows.append(row);continue
   shapes=[];cells=0;outside=0;text=0;background=0;disjoint=0;complex_=False
   for ident2 in ids:
    n=nodes.get(ident2)
    if n is None:complex_=True;continue
    if any(c.tag in blocked_tags or any(k.split('}')[-1]=='href' and not v.startswith('#') for k,v in c.attrib.items()) for c in n.iter()):
     row['state']='non-vector';break
    if n.tag==S+'text':text+=1;continue
    if n.tag not in shape_tags:
     if n.tag not in (S+'g',):complex_=True
     else:complex_=True
     continue
    if ident2 not in shape_cache:
     obj=objs.get(ident2)
     try:shape_cache[ident2]=shape_data(obj) if isinstance(obj,Shape) else None
     except Exception:shape_cache[ident2]=None
    sd=shape_cache[ident2]
    if not sd:complex_=True;continue
    b,seg,sty,rect=sd
    if not inside(b,box):
     X,Y,R,B=b;x,y,W,H=box
     if R<x-.85 or X>x+W+.85 or B<y-.85 or Y>y+H+.85:
      disjoint+=1;continue
     # Page/hull context spanning several component regions is omitted from
     # symbol candidates. Smaller boundary crossings remain unresolved.
     if R-X>3*W and B-Y>3*H:
      background+=1;continue
     outside+=1;continue
    w=b[2]-b[0];h=b[3]-b[1]
    # Source damage cells use 6.75 pt squares and 1.5 pt borders.
    if rect and abs(w-h)<.03 and any(abs(w-z)<.04 for z in (6.75,8.25)):
     cells+=1;continue
    cur=n
    while cur is not None:
     if any(k in cur.attrib for k in ('clip-path','mask','filter')):complex_=True
     cur=parent.get(cur)
    shapes.append(sd)
   if row['state']=='non-vector':pass
   elif not shapes:row['state']='no-separable-symbol'
   else:
    try:
     row['fingerprint']=normalize(shapes)
     row['state']='complex-candidate' if complex_ or outside else 'candidate'
    except Exception as ex:row['state']='geometry-error'
   row.update(cellsRemoved=cells,textRemoved=text,outsideExcluded=outside,backgroundExcluded=background,disjointExcluded=disjoint)
   rows.append(row)
  art.source_tree.cache_clear()
 print('rows',len(rows),'errors',len(errors),flush=True)
 out=args.output;out.mkdir(parents=True,exist_ok=True)
 (out/'instances.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
 (out/'source-errors.json').write_text(json.dumps(errors,indent=2)+'\n')
 report(rows,out)
def report(rows,out):
 states=collections.Counter(r['state'] for r in rows)
 state_by_id={r['id']:r['state'] for r in rows}
 exact=collections.defaultdict(list)
 for e in index['entries']+curated:
  if e.get('kind')!='ship-component' or state_by_id[e['id']] in ('non-vector','missing-selection','extraction-error','source-parse-error'):continue
  v={**e,**reviews.get(e['id'],{})}
  key=sha([index['sources'][e['source']],v['elements'],v['viewBox'],v.get('clip',False)])
  exact[key].append(e['id'])
 by=collections.defaultdict(list)
 for r in rows:
  if 'fingerprint' in r:by[r['fingerprint']].append(r)
 safe={k:[r for r in v if r['state']=='candidate'] for k,v in by.items()}
 safe={k:v for k,v in safe.items() if v}
 mechanical=collections.Counter((r.get('kind'),r.get('weaponId') if r.get('kind')=='weapon' else None) for r in rows if r.get('kind'))
 pairs={(r['fingerprint'],r.get('kind'),r.get('weaponId') if r.get('kind')=='weapon' else None) for r in rows if 'fingerprint' in r}
 summary={'sourceIndexSha256':hashlib.sha256((ROOT/'assets/scs-catalogue/source-index.json.gz').read_bytes()).hexdigest(),
  'reviewFileSha256':hashlib.sha256((ROOT/'assets/scs-catalogue/component-artwork-reviews.json').read_bytes()).hexdigest(),
  'instances':len(rows),'exactVectorSourceSelections':len(exact),
  'exactSourceRepeatedInstances':sum(len(v)-1 for v in exact.values()),
  'weaponInstances':sum(r.get('kind')=='weapon' for r in rows),
  'mechanicalKindCount':len({r.get('kind') for r in rows if r.get('kind')}),'weaponIdCount':len({r.get('weaponId') for r in rows if r.get('kind')=='weapon' and r.get('weaponId')}),
  'mechanicalReferenceGroups':len(mechanical),'states':dict(states),'distinctCandidateFingerprints':len(by),
  'candidateInstances':sum(map(len,by.values())),'candidateRepeatedInstances':sum(len(v)-1 for v in by.values()),
  'strictCandidateFingerprints':len(safe),
  'strictCandidateInstances':sum(map(len,safe.values())),
  'strictCandidateRepeatedInstances':sum(len(v)-1 for v in safe.values()),
  'artworkMechanicalPairs':len(pairs),
  'approvedInstanceReviews':sum(r['id'] in reviews and reviews[r['id']].get('status')=='approved' for r in rows),
  'mechanicalGroups':[{'kind':k[0],'weaponId':k[1],'instances':v} for k,v in sorted(mechanical.items(),key=lambda kv:str(kv[0]))]}
 (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
 (out/'exact-source-groups.json').write_text(json.dumps({k:v for k,v in exact.items() if len(v)>1},separators=(',',':'))+'\n')
 (out/'groups.json').write_text(json.dumps({k:[r['id'] for r in v] for k,v in sorted(by.items())},separators=(',',':'))+'\n')
 print(json.dumps({k:v for k,v in summary.items() if k!='mechanicalGroups'},indent=2),flush=True)
if __name__=='__main__':main()
