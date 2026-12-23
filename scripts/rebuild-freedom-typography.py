"""Reconstruct positioned SVG text from recoverable glyph references."""
import json, re, math, pathlib, collections
from lxml import etree as E
from fontTools.ttLib import TTFont
root=pathlib.Path(__file__).resolve().parents[1]
base=root/'ship-imports/civilian-freedom-station-2258'
mapping=json.loads((base/'typography-rebuild-map.json').read_text())
old=json.loads((base/'original-glyph-map.json').read_text())
families={p:mapping['maps'][k] for k,ps in mapping['prefixes'].items() for p in ps}
reverse={v:k for group in old['maps'].values() for k,v in group.items()}
ns='http://www.w3.org/2000/svg'
href='{http://www.w3.org/1999/xlink}href'
fonts={family:TTFont(root/weights.get('500',weights.get('400'))) for family,weights in mapping['fonts'].items()}
def advance(family,char,size):
 f=fonts[family]; glyph=f.getBestCmap().get(ord(char))
 return f['hmtx'][glyph][0]*size/f['head'].unitsPerEm if glyph else None
for suffix in ['live','schematic']:
 p=root/f'public/images/civilian-freedom-station-2258-{suffix}.svg'
 tree=E.parse(str(p)); counts=collections.Counter(); missing=collections.Counter()
 chars=dict(reverse)
 for u in tree.iter('{'+ns+'}use'):
  ref=(u.get(href) or u.get('href') or '').lstrip('#')
  if u.get('data-text') is not None: chars[ref]=u.get('data-text')
 for u in list(tree.iter('{'+ns+'}use')):
  ref=(u.get(href) or u.get('href') or '').lstrip('#')
  m=re.fullmatch(r'(?:(.*)-)?font_(\d+)_(\d+)',ref)
  if not m: continue
  prefix,num,_=m.groups()
  family=families.get(prefix or '',{}).get(num)
  char=u.get('data-text',chars.get(ref))
  tr=re.fullmatch(r'(.*?)matrix\(([^)]+)\)',u.get('transform',''))
  if not family or char is None or not tr:
   missing[ref]+=1;continue
  a,b,c,d,x,y=map(float,re.split(r'[,\s]+',tr.group(2).strip()))
  size=math.hypot(a,b)
  if not size: missing[ref]+=1;continue
  t=E.Element('{'+ns+'}text')
  for k,v in u.attrib.items():
   if k not in (href,'href','transform','data-text'):t.set(k,v)
  t.set('font-family',family);t.set('font-size',str(size))
  t.set('font-weight','500' if family=='City' else '400')
  t.set('transform',tr.group(1)+f'matrix({a/size},{b/size},{-c/size},{-d/size},{x},{y})')
  t.set('x','0');t.set('y','0')
  t.text='' if char=='�' else char
  t.tail=u.tail
  u.getparent().replace(u,t);counts[family]+=1
 # Re-centre weapon identifier runs on their existing anchor using actual font advances.
 for g in tree.iter('{'+ns+'}g'):
  if not re.fullmatch(r'w_\d+-number',g.get('id','')): continue
  ts=list(g.findall('{'+ns+'}text'))
  if not ts: continue
  label=g.get('aria-label','')
  if not label.isdigit(): raise RuntimeError('Missing weapon identifier label')
  size=11.25
  x0,y0=map(float,ts[0].get('transform').split('matrix(')[-1].rstrip(')').split(',')[-2:])
  centre=x0+len(label)*7.6725/2
  width=sum(advance('Omni Black',c,size) for c in label)
  t=ts[0];t.set('transform',f'translate({centre-width/2} {y0})');t.text=label
  for other in ts[1:]:g.remove(other)
 # Report actual font coverage and metrics for all reconstructed text.
 report=collections.Counter(); absent=collections.Counter()
 for t in tree.iter('{'+ns+'}text'):
  family=t.get('font-family'); size=float(t.get('font-size','0'))
  if family not in fonts: continue
  for char in t.text or '':
   w=advance(family,char,size)
   if w is None: absent[(family,char)]+=1
   else: report[family]+=1
 print('Font metric coverage',dict(report),'missing',dict(absent))
 print(suffix,dict(counts),'unresolved',dict(missing))
 if missing: raise RuntimeError('Unresolved glyph references; refusing partial output')
 # Stage 2D.1: extend the card frames into the reserved white gutter.
 # Keep nested source viewports and icon scale intact; replace only the left seam.
 group=tree.xpath('//*[@id="weapon-data-original-cards"]')[0]
 cards=[c for c in group if c.tag=='{'+ns+'}svg' and c.get('id','').startswith('card-')]
 assert len(cards)==6
 for card in cards:
  x,y,w,h=[float(card.get(k)) for k in ('x','y','width','height')]
  assert abs(x-666.9)<.001 and abs(w-71.1)<.001
  left=647.4
  extension=E.Element('{'+ns+'}g',id=card.get('id')+'-left-extension')
  # Cover only the original left border (0.75 source units at 0.79 scale).
  E.SubElement(extension,'{'+ns+'}rect',x=str(left),y=str(y),width=str(x-left+0.65),height=str(h),fill='white')
  E.SubElement(extension,'{'+ns+'}path',d=f'M{x+0.65} {y+0.25} H{left} V{y+h-0.25} H{x+0.65}',fill='none',stroke='#231f20',**{'stroke-width':'0.59'})
  group.insert(group.index(card)+1,extension)
  # Stage 2D.2: move visible lettering into the new gutter without exposing
  # the clipped neighbouring source sheet. Copy only text inside each viewport.
  moved=E.Element('{'+ns+'}g',id=card.get('id')+'-repositioned-text')
  scale=w/90
  for t in list(card.iter('{'+ns+'}text')):
   # Nested blast symbol source is artwork, not the card's data text.
   if any(a.tag=='{'+ns+'}svg' and a is not card for a in t.iterancestors() if a is not tree.getroot()): continue
   tr=re.fullmatch(r'matrix\(([^)]+)\)',t.get('transform',''))
   if not tr: continue
   a,b,c,d,tx,ty=map(float,tr.group(1).split(','))
   if not (0<=tx<90 and 0<ty<=h/scale): continue
   if not (abs(b)<1e-6 and abs(c)<1e-6): continue
   import copy
   clone=copy.deepcopy(t)
   clone.attrib.pop('id',None)
   clone.set('transform',f'matrix({a*scale},0,0,{d*scale},{x+tx*scale-19.5},{y+ty*scale})')
   clone.set('font-size',t.get('font-size'))
   if not clone.get('fill'):
    clone.set('fill',next((a.get('fill') for a in t.iterancestors() if a.get('fill')), '#231f20'))
   moved.append(clone)
   # Remove the original glyph entirely: inherited visibility can be overridden.
   t.getparent().remove(t)
  group.insert(group.index(extension)+1,moved)
  print('Stage 2D.2',card.get('id'),'relocated glyphs',len(moved))
 print('Stage 2D.1: six card frames extended left by 19.5 units; source viewports unchanged')
 out=root/'typography-preview';out.mkdir(exist_ok=True)
 tree.write(str(out/p.name),encoding='utf-8',xml_declaration=True)
