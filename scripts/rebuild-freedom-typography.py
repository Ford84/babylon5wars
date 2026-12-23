"""Reconstruct positioned SVG text from recoverable glyph references."""
import json, re, math, pathlib, collections
from lxml import etree as E
root=pathlib.Path(__file__).resolve().parents[1]
base=root/'ship-imports/civilian-freedom-station-2258'
mapping=json.loads((base/'typography-rebuild-map.json').read_text())
old=json.loads((base/'original-glyph-map.json').read_text())
families={p:mapping['maps'][k] for k,ps in mapping['prefixes'].items() for p in ps}
reverse={v:k for group in old['maps'].values() for k,v in group.items()}
ns='http://www.w3.org/2000/svg'
href='{http://www.w3.org/1999/xlink}href'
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
 print(suffix,dict(counts),'unresolved',dict(missing))
 if missing: raise RuntimeError('Unresolved glyph references; refusing partial output')
 out=root/'typography-preview';out.mkdir(exist_ok=True)
 tree.write(str(out/p.name),encoding='utf-8',xml_declaration=True)
