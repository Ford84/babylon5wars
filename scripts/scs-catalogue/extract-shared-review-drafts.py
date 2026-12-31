"""Extract source-vector component and key drafts for shared system review."""
import argparse, collections, importlib.util, json, os, subprocess, tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2])
p.add_argument('--output',type=Path,required=True)
p.add_argument('--bounds-cache',type=Path)
a=p.parse_args();root=a.root.resolve();out=a.output;out.mkdir(parents=True,exist_ok=True)
def load(name,file):
 s=importlib.util.spec_from_file_location(name,file);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
libmod=load('library',root/'scripts/scs-catalogue/component-library.py')
lib=libmod.ComponentLibrary(root);art=libmod.source_artwork();art.ROOT=root
S=libmod.SVG
ET.register_namespace('',S[1:-1])
proposal=json.loads((root/'assets/scs-catalogue/shared-component-proposals.json').read_text())
cache={}
def bounds(path,digest,tree):
 if digest in cache:return cache[digest]
 f=a.bounds_cache/(digest+'.json') if a.bounds_cache else None
 if f and f.exists():b=json.loads(f.read_text())
 else:
  with tempfile.NamedTemporaryFile(suffix='.svg',delete=False) as tmp:
   ET.ElementTree(tree).write(tmp,encoding='utf-8',xml_declaration=True);name=tmp.name
  try:
   proc=subprocess.run(['inkscape',name,'--query-all'],capture_output=True,text=True,check=True)
  finally:os.unlink(name)
  b={}
  for line in proc.stdout.splitlines():
   try:
    i,x,y,w,h=line.split(',');b[i]=list(map(float,(x,y,w,h)))
   except ValueError:pass
  if f:
   f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(b,separators=(',',':')))
 cache[digest]=b;return b
def contained(b,box,t=.9):
 x,y,w,h=b;X,Y,W,H=box
 return w>=0 and h>=0 and (w>0 or h>0) and x>=X-t and y>=Y-t and x+w<=X+W+t and y+h<=Y+H+t
def enclosing_box(ids,b):
 x=min(b[i][0] for i in ids);y=min(b[i][1] for i in ids)
 r=max(b[i][0]+b[i][2] for i in ids);bt=max(b[i][1]+b[i][3] for i in ids)
 return [round(x-.5,4),round(y-.5,4),round(r-x+1,4),round(bt-y+1,4)]
records={};errors=[]
for key,group in sorted(proposal['systems'].items()):
 if group['status']!='requires-source-review':continue
 ident=group['proposedSourceComponentId']
 try:
  selected=lib.selection(ident);source=selected['source'];digest=selected['sourceSha256']
  tree=art.source_tree(source,digest);nodes={n.get('id'):n for n in tree.iter() if n.get('id')}
  b=bounds(source,digest,tree);box=selected['viewBox']
  allowed={S+t for t in ('path','rect','line','polygon','polyline','circle','ellipse','use','text','g')}
  X,Y,W,H=box
  pool=list(selected['elements'])
  # Locate the original outline around the indexed damage grid when the
  # index selected only the grid. Search the same source, never another sheet.
  cells=[i for i in pool if i in b and i in nodes and nodes[i].tag in allowed
         and abs(b[i][2]-b[i][3])<.1
         and any(abs(b[i][2]-z)<.12 for z in (6.75,8.25))
         and contained(b[i],box,2)]
  if cells:
   # Keep the largest connected set of standard damage cells.
   cp={i:i for i in cells}
   def cf(i):
    while cp[i]!=i:cp[i]=cp[cp[i]];i=cp[i]
    return i
   def near(i,j,t=.9):
    x,y,w,h=b[i];xx,yy,ww,hh=b[j]
    return x<=xx+ww+t and xx<=x+w+t and y<=yy+hh+t and yy<=y+h+t
   for j,i in enumerate(cells):
    for k in cells[:j]:
     if near(i,k):cp[cf(i)]=cf(k)
   cg=collections.defaultdict(list)
   for i in cells:cg[cf(i)].append(i)
   grid=max(cg.values(),key=len)
   gx,gy,gw,gh=enclosing_box(grid,b);gr=gx+gw;gb=gy+gh
   outlines=[]
   for i,(x,y,w,h) in b.items():
    if i not in nodes or nodes[i].tag not in {S+'path',S+'rect',S+'polygon',S+'ellipse',S+'circle'}:continue
    if (x<=gx+1.5 and y<=gy+1.5 and x+w>=gr-1.5 and y+h>=gb-1.5
        and w*h>gw*gh*1.15 and w<=gw*3 and h<=gh*3):
     outlines.append((w*h,i))
   if outlines:
    _,outline=min(outlines)
    ox,oy,ow,oh=b[outline]
    for i,(x,y,w,h) in b.items():
     if (i in nodes and nodes[i].tag in allowed and nodes[i].tag!=S+'text'
         and abs(x-ox)<.15 and abs(y-oy)<.15 and abs(w-ow)<.15 and abs(h-oh)<.15
         and i not in pool):pool.append(i)
    if outline not in pool:pool.append(outline)
  eligible=[]
  for i in pool:
   if i not in b or i not in nodes or nodes[i].tag not in allowed or nodes[i].tag==S+'text':continue
   x,y,w,h=b[i]
   if w<0 or h<0 or (w==0 and h==0) or w>1.6*W or h>1.6*H:continue
   if not (X-W*.35<=x+w/2<=X+W*1.35 and Y-H*.35<=y+h/2<=Y+H*1.35):continue
   eligible.append(i)
  if not eligible:raise ValueError('No local source elements')
  # Connected bounding boxes isolate the body and grid from neighbouring
  # firing-arc and hit-table markers. This remains a draft heuristic.
  parent={i:i for i in eligible}
  def find(i):
   while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
   return i
  def touches(u,v):
   x,y,w,h=b[u];xx,yy,ww,hh=b[v];t=.1
   return x<=xx+ww+t and xx<=x+w+t and y<=yy+hh+t and yy<=y+h+t
  for j,i in enumerate(eligible):
   for k in eligible[:j]:
    if touches(i,k):parent[find(i)]=find(k)
  clusters=collections.defaultdict(list)
  for i in eligible:clusters[find(i)].append(i)
  def score(ids):
   cells=sum(abs(b[i][2]-b[i][3])<1 and 5.5<=b[i][2]<=9 for i in ids)
   bb=enclosing_box(ids,b)
   return (cells,bb[2]*bb[3],len(ids))
  keyids=max(clusters.values(),key=score)
  keybox=enclosing_box(keyids,b)
  ids=[i for i in pool if i in keyids or
       (i in b and i in nodes and nodes[i].tag==S+'text' and contained(b[i],keybox))]
  box=keybox
  if keybox[2]<=0 or keybox[3]<=0:raise ValueError('Empty key bounds')
  piece=art.extract(source,digest,ids,box,True);icon=art.extract(source,digest,keyids,keybox,True)
  libmod.require_vectors(piece);libmod.require_vectors(icon)
  folder=out/key.replace(':','-');folder.mkdir(exist_ok=True)
  meta={'system':key,'sourceComponentId':ident,'source':source,'sourceSha256':digest,
        'status':'draft-needs-visual-review','component':{'elements':ids,'viewBox':box,'clip':True},
        'key':{'elements':keyids,'viewBox':keybox,'clip':True},
        'originalSelectionSha256':selected['selectionSha256'],
        'reviewFlags':['key-is-scaled-component'] + (
         ['outline-not-established'] if not any(b[i][2]>10 and b[i][3]>10
          and not (abs(b[i][2]-b[i][3])<.12 and any(abs(b[i][2]-z)<.12 for z in (6.75,8.25)))
          for i in keyids) else []),
        'notes':['Source elements selected by connected bounding boxes. Check outline completeness, adjacent marks, and key legibility.','SVG text excluded from key; lettering converted to paths may remain.']}
  for name,svg in [('component',piece),('key',icon)]:
   metadata=ET.Element(S+'metadata');metadata.text=json.dumps({k:meta[k] for k in ('system','sourceComponentId','source','sourceSha256','status')},sort_keys=True)
   svg.insert(0,metadata);ET.ElementTree(svg).write(folder/(name+'.svg'),encoding='utf-8',xml_declaration=True)
  records[key]=meta
 except (ValueError,OSError,ET.ParseError,subprocess.SubprocessError) as ex:
  errors.append({'system':key,'sourceComponentId':ident,'error':str(ex)})
manifest={'version':1,'status':'draft-needs-visual-review','drafts':records,'errors':errors}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'drafts':len(records),'errors':errors},indent=2))
raise SystemExit(bool(errors))
