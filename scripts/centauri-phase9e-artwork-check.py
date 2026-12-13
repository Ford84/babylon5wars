"""Checks exact transferred Phase 9E drafts; never registers a hull.
--prepare verifies pinned source/artwork/geometry checksums and copies the
drafts to bundles. --verify reads real Chromium live/static render results.
"""
import hashlib,json,pathlib,shutil,sys,xml.etree.ElementTree as ET
from PIL import Image
ROOT=pathlib.Path('artwork-review/centauri-phase9e')
BUNDLES=pathlib.Path('bundles')
N='{http://www.w3.org/2000/svg}'
def require(ok,message):
 if not ok:raise ValueError(message)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
GEOMETRY={
 'centauri-centaurum-upgraded-v1-2e-s5':'1857289245480f7d932e512a8de1ce8bd455e5ae3c2934bcc1993eb5c6989eef',
 'centauri-optine-upgraded-v1-2e-s5':'24cbb4b96466a6014869776242378b9ab9eb9daaa988421a108bc43cf9aebf1a',
 'centauri-talvan-upgraded-v1-2e-s5':'8924445403b40f6476c6a313744e6e062c425ab33c1188da8c0894a12670944c'}
FONTS={'City':'CityMedium','Badloc ICG':'BadlocICG','Engravers Gothic BT':'EngraversGothicBT-Regular','Omni Black':'OmniBlack','OCR-A BT':'OCRAbyBT-Regular'}
def geometry(p,row):
 require(digest(p)==GEOMETRY[row['id']],'Geometry evidence checksum '+row['id'])
 g=load(p)
 require(g['id']==row['id'] and g['sourceSha256']==row['sourceSha256'],'Source identity mismatch')
 cells=[r for group in g['groups'] for r in group['rects']]
 require(all(len(group['rects'])==group['count'] for group in g['groups']),'Group length mismatch')
 require(len(cells)==len(set(map(tuple,cells)))==g['totalCells']==row['cells'],'Geometry partition count')
 require(all(0<=x<X<=612 and 0<=y<Y<=792 and abs(X-x-6.75)<.02 and abs(Y-y-6.75)<.02 for x,y,X,Y in cells),'Invalid cell rectangle')
 return cells
def edges(p,cells):
 with Image.open(p) as im:
  require(im.size==(1224,1584),'Unexpected screenshot dimensions '+str(p))
  pixels=im.convert('RGB').load()
  def dark(x,y):return max(pixels[x,y])<100
  def edge(x,y,X,Y):
   x,y,X,Y=[round(i*2) for i in (x,y,X,Y)]
   if x==X:
    samples=list(range(min(y,Y)+2,max(y,Y)-1))
    return sum(any(dark(xx,yy) for xx in range(max(0,x-2),min(1224,x+3))) for yy in samples)/len(samples)
   samples=list(range(min(x,X)+2,max(x,X)-1))
   return sum(any(dark(xx,yy) for yy in range(max(0,y-2),min(1584,y+3))) for xx in samples)/len(samples)
  scores=[min(edge(x,y,X,y),edge(x,Y,X,Y),edge(x,y,x,Y),edge(X,y,X,Y)) for x,y,X,Y in cells]
  failed=[i for i,s in enumerate(scores) if s<.75]
  require(not failed,f'{p.name}: {len(failed)} missing borders; indices {failed[:20]}, minimum score {min(scores)}')
  return {'cells':len(cells),'passed':len(cells),'minimumEdgeCoverage':min(scores),'sha256':digest(p)}
pinned=load(pathlib.Path('docs/centauri-phase9e-local-artwork-review.json'))['entries']
manifest=load(ROOT/'review-manifest.json')
require(len(pinned)==len(manifest)==3,'Expected three drafts')
require({x['id'] for x in pinned}==set(GEOMETRY)=={x['id'] for x in manifest},'Missing hull')
mode=sys.argv[1]
require(mode in ('--prepare','--verify'),'Specify --prepare or --verify')
if mode=='--prepare':
 require(not BUNDLES.exists(),'Refuse to overwrite earlier review directory')
 BUNDLES.mkdir()
rows=[]
for row in pinned:
 id=row['id'];src=ROOT/id;d=BUNDLES/id
 actual=next(x for x in manifest if x['id']==id)
 for k in ('sourceSha256','liveSha256','staticSha256','cells'):require(actual[k]==row[k],id+' manifest '+k)
 cells=geometry(src/'source-geometry.json',row)
 for suffix,k in [('-live.svg','liveSha256'),('-v1-schematic.svg','staticSha256')]:
  p=src/(id+suffix);require(digest(p)==row[k],'SVG digest mismatch '+str(p))
  root=ET.parse(p).getroot()
  require(root.get('viewBox')=='0 0 612 792','Wrong SVG geometry')
  texts=list(root.iter(N+'text'))
  if suffix=='-live.svg':
   require(set(t.get('font-family') for t in texts)==set(FONTS),'Wrong live font family set '+id)
   spans=list(root.iter(N+'tspan'));ss=[s.text or '' for s in spans]
   if 'optine' in id:require('Turn Cost    1   2   3   4   5   6   7   8   9  10  11  12' in ss,'Optine corrected speed 3 missing')
   if 'talvan' in id:
    require(any('11-12:' in s and 'Sensors' in s for s in ss),'Talvan corrected chart missing')
    require(not any('10-12:' in s and 'Sensors' in s for s in ss),'Talvan overlapping chart')
    require(any(s.text=='1' and s.get('x')=='379.998' and s.get('y')=='-233' for s in spans),'Talvan original rating missing')
  else:require(not texts,'Static sheet must use outlines')
 if mode=='--prepare':
  shutil.copytree(src,d)
  print('PASS exact local reviewed bytes and geometry',id,len(cells),flush=True)
 else:
  for suffix,k in [('-live.svg','liveSha256'),('-v1-schematic.svg','staticSha256')]:require(digest(d/(id+suffix))==row[k],'Rendered file changed')
  fonts=load(d/'browser-font-review.json')
  require(fonts['id']==id and set(fonts['fonts'])==set(FONTS),'Browser font set '+id)
  for family,ps in FONTS.items():
   f=fonts['fonts'][family]
   require(f['postscriptNames']==[ps] and f['glyphs']>0 and f['nodes']>0,'Actual font identity mismatch '+family+' '+id)
  live=edges(d/'browser-live.png',cells);static=edges(d/'browser-static.png',cells)
  result={'id':id,'sourceSha256':row['sourceSha256'],'liveSha256':row['liveSha256'],'staticSha256':row['staticSha256'],'geometrySha256':GEOMETRY[id],'live':live,'static':static,'fontReport':fonts,'registrationAllowed':False,'review':'browser fonts and geometry passed; physical system mapping and final human visual acceptance pending'}
  (d/'browser-geometry-review.json').write_text(json.dumps(result,indent=2)+'\n')
  rows.append(result)
  print('PASS real Chromium fonts and both border renders',id,len(cells),flush=True)
if mode=='--verify':
 require(sum(x['live']['passed'] for x in rows)==sum(x['static']['passed'] for x in rows)==1664,'Expected 1664 cells per render')
 (BUNDLES/'phase9e-browser-review.json').write_text(json.dumps(rows,indent=2)+'\n')
 print('PASS 1664/1664 cells live and 1664/1664 static, all five real fonts per sheet')
