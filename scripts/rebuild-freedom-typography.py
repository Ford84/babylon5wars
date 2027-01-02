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
  # Extend the right edge without widening the source viewport.
  right=x+w+3
  E.SubElement(extension,'{'+ns+'}rect',x=str(x+w-0.65),y=str(y),width='3.65',height=str(h),fill='white')
  E.SubElement(extension,'{'+ns+'}path',d=f'M{x+w-0.65} {y+0.25} H{right} V{y+h-0.25} H{x+w-0.65}',fill='none',stroke='#231f20',**{'stroke-width':'0.59'})
  group.insert(group.index(card)+1,extension)
  # Stage 2D.2: move visible lettering into the new gutter without exposing
  # the clipped neighbouring source sheet. Copy only text inside each viewport.
  moved=E.Element('{'+ns+'}g',id=card.get('id')+'-repositioned-text')
  scale=w/90
  # Stage 2D.3: retain energy figures at their source diamond centres.
  specs={
   'card-medium-laser':(80.1871,21.9377,80.2494,47.2419,2, -7),
   'card-heavy-pulse':(80.1871,18.5624,79.6806,59.5237,2,-10),
   'card-standard-particle':(80.7375,18.5624,79.95,44.55,2,-8),
   'card-flak':(80.1871,42.94418,79.79445,20.4056,2,-7),
   'card-medium-blast':(78.911029,20.419068,78.911029,55.5035,2,-7)}
  spec=specs.get(card.get('id'))
  if spec:
   dx,dy,ix,iy,factor,shift=spec
   # Match the source artwork by its path signature, not by a broad clip.
   signatures={
    'card-medium-laser':('M585.5298 586.3072',),
    'card-heavy-pulse':('M580.6782 653.0579','M582.0984 653.0579','M581.263 655.5641','M582.0984 655.731','M581.263 658.2369','M582.0984 658.404','M581.263 658.404','M581.1609 660.9284'),
    'card-standard-particle':('M586.8 600.7498',),
    'card-flak':('M48.4219 385.291','M47.8989 382.291','M52.1489 382.291'),
    'card-medium-blast':('M0 0H2.767V5.157H3.702',)}
   # Lift only identified symbols above the source card's white masks.
   symbols=E.Element('{'+ns+'}g',id=card.get('id')+'-symbols')
   group.insert(group.index(extension)+1,symbols)
   column=78
   halfheight={'card-medium-laser':7.701,'card-heavy-pulse':10.024,'card-standard-particle':9.45,'card-flak':7.44,'card-medium-blast':7.4015}[card.get('id')]
   target_y=h/scale-2-factor*halfheight
   diamond_y=target_y-factor*halfheight-12.5
   # Reduce the approved diamond and numeral dimensions to 75%, retaining centres.
   diamond_radius=10.125*0.75
   E.SubElement(symbols,'{'+ns+'}path',d=f'M{x+scale*(column-diamond_radius)} {y+scale*diamond_y} l{scale*diamond_radius} {-scale*diamond_radius} l{scale*diamond_radius} {scale*diamond_radius} l{-scale*diamond_radius} {scale*diamond_radius} Z',fill='white',stroke='#231f20',**{'stroke-width':str(1.125*scale)})
   changed=0
   for pth in list(card.iter('{'+ns+'}path')):
    if card.get('id')!='card-medium-blast' and any(a.tag=='{'+ns+'}svg' and a is not card for a in pth.iterancestors() if a is not tree.getroot()): continue
    pd=pth.get('d','')
    if pd.startswith(('M577.1246','M579.375','M0 0 5.153')):
     dm=re.fullmatch(r'matrix\(1,0,0,-1,([^,]+),([^,]+)\)',pth.get('transform',''))
     if dm:
      px0,py0=map(float,dm.groups())
      fm=re.match(r'M(-?[\d.]+) (-?[\d.]+)',pd)
      if fm and abs(px0+float(fm[1])-(dx-5))<1 and abs(py0-float(fm[2])-dy)<1:
       pth.getparent().remove(pth)
       continue
    if not pd.startswith(signatures[card.get('id')]): continue
    trp=re.fullmatch(r'matrix\(1,0,0,-1,([^,]+),([^,]+)\)',pth.get('transform',''))
    if not trp: continue
    px,py=map(float,trp.groups())
    first=re.match(r'M(-?[\d.]+) (-?[\d.]+)',pth.get('d'))
    if not first: continue
    fx,fy=map(float,first.groups())
    if abs(px+fx-ix)>12 or abs(py-fy-iy)>14: continue
    # Keep the enlarged icon inside the right edge and bottom of its card.
    pth.set('transform',f'translate({x} {y}) scale({scale}) translate({column} {target_y}) scale({factor}) translate({-ix} {-iy}) '+pth.get('transform'))
    pth.attrib.pop('id',None)
    symbols.append(pth)
    changed+=1
   if not changed: raise RuntimeError('No weapon icon paths matched '+card.get('id'))
   print('Stage 2D.3',card.get('id'),'scaled icon paths',changed)
  for t in list(card.iter('{'+ns+'}text')):
   # Nested blast symbol source is artwork, not the card's data text.
   nested=any(a.tag=='{'+ns+'}svg' and a is not card for a in t.iterancestors() if a is not tree.getroot())
   if nested and card.get('id')!='card-medium-blast': continue
   tr=re.fullmatch(r'matrix\(([^)]+)\)',t.get('transform',''))
   if not tr: continue
   a,b,c,d,tx,ty=map(float,tr.group(1).split(','))
   if not (0<=tx<90 and 0<ty<=h/scale): continue
   if not (abs(b)<1e-6 and abs(c)<1e-6): continue
   if spec and (t.text or '').isdigit() and abs(tx-spec[0])<5 and abs(ty-spec[1]-2)<2:
    t.set('transform',f'matrix({a*scale},0,0,{d*scale},{x+scale*(column-0.75*advance(t.get("font-family"),t.text,float(t.get("font-size"))))},{y+scale*(diamond_y+1.5*(ty-spec[1]))})')
    t.set('font-size',str(1.5*float(t.get('font-size'))))
    t.attrib.pop('id',None)
    symbols.append(t)
    continue
   if nested: continue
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
  if spec:
   group.remove(symbols)
   group.insert(group.index(moved)+1,symbols)
  print('Stage 2D.2',card.get('id'),'relocated glyphs',len(moved))
 print('Stage 2D.1: six card frames extended left by 19.5 units; source viewports unchanged')
 # Align the aft duplicate with the original and match the forward gap.
 # Original damage-row left edges: forward 234.5, aft 239.
 # Duplicate left edges: both 202; retain aft horizontal position.
 for section,dx,dy in [('forward',-4.5,0),('aft',0,8.25)]:
  hangar=tree.xpath(f'//*[@id="hangar_{section}_2"]')[0]
  hangar.set('transform',f'translate({dx} {dy}) '+hangar.get('transform'))
 # Centre the partial final reactor rows (three cells in the preceding row).
 for section in ('forward','port','starboard','aft','primary'):
  cells=(10,) if section=='primary' else (13,14)
  offset=6.75 if section=='primary' else 3.375
  for n in cells:
   cell=tree.xpath(f'//*[@id="reactor_{section}-cell-{n}"]')[0]
   cell.set('transform',f'translate({offset} 0) '+cell.get('transform'))
 # Move the actual legend icon only, retaining its text and viewport.
 legend=tree.xpath('//*[@id="legend-row-medium-blast"]')[0]
 paths=[p for p in legend.iter('{'+ns+'}path') if p.get('d','').startswith('M0 0H2.767V5.157H3.702') and p.get('transform','').startswith('matrix(1,0,0,-1,7.523')]
 assert len(paths)==1
 paths[0].set('transform','translate(-2 0) '+paths[0].get('transform'))
 # Mask the narrow neighbouring-source stroke at the left of the blast legend row.
 # The relocated icon starts at x=5.523; keep its artwork and outer frame intact.
 E.SubElement(legend,'{'+ns+'}rect',x='0.5',y='0',width='3.5',height='18',fill='white',id='blast-legend-stray-line-mask')
 out=root/'typography-preview';out.mkdir(exist_ok=True)
 tree.write(str(out/p.name),encoding='utf-8',xml_declaration=True)
