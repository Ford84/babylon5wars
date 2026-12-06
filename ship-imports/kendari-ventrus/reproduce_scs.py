#!/usr/bin/env python3
"""Faithful SCS variants from the user's original Centauri PDF archive.
Usage: python reproduce_scs.py /path/to/centauri_official.zip [output_dir]
Requires PyMuPDF and lxml. Original fonts are not bundled.
"""
import copy, hashlib, json, math, sys, zipfile
from collections import Counter
from pathlib import Path
import fitz
from lxml import etree as E
from illustration.place import place
NS='http://www.w3.org/2000/svg'; XL='http://www.w3.org/1999/xlink'
S=lambda t:'{'+NS+'}'+t
DARK='#231f20'
SOURCES={
 'kendari':('Wars of the Centauri Republic/centauri kendari fleet scout.pdf','6ba980b4470bb747b6fc2e05cb3680c43fb3cba4f30e6757061005ed19009451'),
 'ventrus':('Variants-6/centauri ventrus lt cruiser.pdf','225d4095e6d072b93d440f23698418667789d463e2516f503fec6c49a76237b0')}
FONTS={'City':'City','EngraversGothicBT':'Engravers Gothic BT','OmniBlack':'Omni Black','OCR':'OCR-A BT','BadlocICG':'Badloc ICG'}
# Each region is the original printed mount or the complete printed refit component.
# Refit symbols are translated, not redrawn or scaled. The source arcs travel with them.
K_TRANS=[((512,634.5,581,692.8),-225.75,-417.5),((496.5,692.5,542,758),-405,-339),((545.8,692.5,595,758),-50,-339)]
V_TRANS=[((510,665,542,751),-414.10,-316.7),((548,665,579,751),-35.78,-316.7)]
K_MASK=[(285,215,356,285),(90,350,139,431),(494,350,550,431)]
V_MASK=[(90,348,131,428),(507,348,549,428)]

def add(parent,tag,**attrs):return E.SubElement(parent,S(tag),{k.replace('_','-'):str(v) for k,v in attrs.items()})
def rect(parent,b,fill='#ffffff',**a):x,y,X,Y=b;return add(parent,'rect',x=x,y=y,width=X-x,height=Y-y,fill=fill,**a)
def txt(parent,x,y,text,size=8,family='City',**a):
 n=add(parent,'text',x=x,y=y,font_size=size,font_family=family,fill=a.pop('fill',DARK),**a);n.text=str(text);n.set('font-weight','500' if family=='City' else '400');n.set('font-style','normal');n.set('font-kerning','none');return n

def source_rects(page,size):
 candidates=set()
 def put(r):
  if abs(r.width-size)<.03 and abs(r.height-size)<.03:candidates.add(tuple(round(v,3) for v in r))
 for d in page.get_drawings():
  put(d['rect']);seq=[]
  for i in d['items']:
   if i[0]=='re':put(i[1]);seq=[]
   elif i[0]=='l':
    a,b=i[1:]
    if not seq or (seq[-1]-a).norm()>.01:seq=[a,b]
    else:seq.append(b)
    if len(seq)==5 and (seq[0]-seq[-1]).norm()<.01:
     put(fitz.Rect(min(v.x for v in seq),min(v.y for v in seq),max(v.x for v in seq),max(v.y for v in seq)));seq=[]
   else:seq=[]
 clean=[]
 for b in sorted(candidates):
  if not any(max(abs(a-c) for a,c in zip(b,x))<.025 for x in clean):clean.append(b)
 return clean

def centre(b):return ((b[0]+b[2])/2,(b[1]+b[3])/2)
def inside(b,region):
 x,y=centre(b);a,c,A,C=region;return a<=x<A and c<=y<C

def groups(rects):
 todo=set(range(len(rects)));out=[]
 while todo:
  g=[todo.pop()];i=0
  while i<len(g):
   b=rects[g[i]];s=b[2]-b[0];adj=[j for j in todo if abs(rects[j][0]-b[0])<s+.07 and abs(rects[j][1]-b[1])<s+.07];g.extend(adj);todo.difference_update(adj);i+=1
  out.append([rects[j] for j in g])
 return sorted(out,key=lambda g:(min(b[1] for b in g),min(b[0] for b in g)))

# Source location anchors, in the order of the verified PDF component groups.
K_GROUPS=[('shuttle_1',405,206.5),('shuttle_2',405,215.5),('weapon_1',266.77,278.95),('weapon_2',359.77,278.95),('forward_structure',307.5,288.75),('forward_starboard_thrust',345.88,332),('forward_port_thrust',268.12,332.22),('sensors',303.5,421),('hangar',371.5,437.5),('reactor',249.88,443.75),('starboard_thrust',489.25,457.5),('port_thrust',132.25,457.75),('port_structure',178,482),('starboard_structure',428.75,483),('primary_structure',300,490.25),('engine',247.25,506.75),('command',363.5,510.75),('aft_structure',245.5,588.25),('aft_starboard_thrust',358,621.5),('aft_port_thrust',242.5,621.75),('jump_aft_centre',303.75,637),('weapon_3',314.1,706.77)]
V_GROUPS=[('shuttle_1',400.04,209.9),('shuttle_2',400.04,220.28),('weapon_5',315.63,247.83),('weapon_1',263.96,276.93),('weapon_2',353.29,276.93),('forward_structure',305.94,290.11),('forward_port_thrust',260.74,327.2),('forward_starboard_thrust',350.06,327.2),('weapon_3',103.49,391.88),('weapon_4',514.71,391.88),('sensors',305.94,411.48),('hangar',369.64,430.98),('reactor',246.55,438.84),('port_thrust',131.35,449.16),('starboard_thrust',487,449.16),('port_structure',173.8,472.37),('starboard_structure',431.36,472.37),('primary_structure',299.49,476.75),('engine',246.55,498.78),('command',363.18,502.21),('weapon_6',109.21,520.64),('weapon_7',515.44,520.64),('aft_structure',247.85,574.23),('aft_port_thrust',246.58,612.69),('aft_starboard_thrust',359.8,612.69),('jump_aft_centre',302.72,628.62),('weapon_8',300.73,694.53),('weapon_9',330.52,694.53)]

def identify(gs,anchors):
 out={}
 for id,x,y in anchors:
  matches=[g for g in gs if abs(min(b[0] for b in g)-x)<.08 and abs(min(b[1] for b in g)-y)<.08]
  assert len(matches)==1,(id,x,y,len(matches));out[id]=matches[0]
 return out

def translated(g,dx,dy):return [tuple(round(v+(dx if i%2==0 else dy),3) for i,v in enumerate(b)) for b in g]

def tracks(page,k,refit):
 q=groups(source_rects(page,6.4545));main=groups(source_rects(page,6.75)) if k else q
 o=identify(main,K_GROUPS if k else V_GROUPS)
 if k and not refit:o.update(identify(q,[('weapon_4',300.76,242.57),('weapon_5',326.76,242.57),('weapon_6',107.87,389.57),('weapon_7',520.53,389.57)]))
 if k and refit:
  new=identify(main,[('weapon_4',526.98,658.56),('weapon_5',558.61,658.56),('weapon_6',506.98,723.56),('weapon_7',528.98,723.56),('weapon_8',558.98,723.56),('weapon_9',580.98,723.56)])
  for i,(id,g) in enumerate(new.items()):_,dx,dy=K_TRANS[i//2];o[id]=translated(g,dx,dy)
 if not k and refit:
  new=identify(q,[('weapon_3',520.81,706.58),('weapon_4',553.68,706.58)])
  for i,(id,g) in enumerate(new.items()):_,dx,dy=V_TRANS[i];o[id]=translated(g,dx,dy)
 def format_track(id,g):
  rows=[]
  for b in sorted(g,key=lambda b:(b[1],b[0])):
   if not rows or abs(b[1]-rows[-1][0][1])>.10:rows.append([])
   rows[-1].append(b)
  flat=[b for row in rows for b in sorted(row,key=lambda b:b[0])]
  return {'boxes':len(flat),'rows':[len(row) for row in rows],'damageBoxes':[{'id':f'{id}:{i+1}','rect':list(b)} for i,b in enumerate(flat)]}
 return {id:format_track(id,g) for id,g in o.items()}

def make(page,kind,refit,live):
 k=kind=='kendari';prefix=kind+('-refit' if refit else '')+('-live' if live else '-static')
 orig=E.fromstring(page.get_svg_image(text_as_path=not live).encode());root=E.Element(S('svg'),nsmap={None:NS,'xlink':XL},width='612',height='792',viewBox='0 0 612 792')
 # Keep PDF-generated vector artwork, including the original logo and copyright lines.
 # Remove the white background of the inset only; all weapon icon fills remain intact.
 if k:
  for e in list(orig.iter(S('path'))):
   d=e.get('d','')
   if d.startswith('M599.2646 11.5V203.75H495.5V11.5H599.2646Z'):
    e.getparent().remove(e)
 # Rather than rely on font fallback for individually positioned glyphs, normalise
 # fonts to the app's existing SCS font roles; preserve exact PDF glyph origins.
 for e in orig.iter():
  if e.tag==S('text'):
   family=e.get('font-family','');e.set('font-family',FONTS.get(family,family));e.set('font-weight','500' if family=='City' else '400')
  if e.tag==S('text'):e.set('font-style','normal');e.set('font-kerning','none')
  if e.text:e.text=e.text.replace('\ufffd',' ')
  for key in list(e.attrib):
   if key.startswith('{http://www.inkscape.org/') or key=='style':del e.attrib[key]
 defs=add(root,'defs');body=add(defs,'g',id=prefix+'-original')
 for child in list(orig):
  if child.tag==S('defs'):
   for item in list(child):defs.append(item)
  else:body.append(child)
 # Prefix all original PDF IDs and local references to avoid collisions in inline SCS.
 mapping={e.get('id'):prefix+'-'+e.get('id') for e in defs.iter() if e.get('id') and not e.get('id').startswith(prefix)}
 for e in defs.iter():
  if e.get('id') in mapping:e.set('id',mapping[e.get('id')])
  for a,v in list(e.attrib.items()):
   for before,after in mapping.items():
    if v==f'#{before}':v=f'#{after}'
    elif v==f'url(#{before})':v=f'url(#{after})'
   e.set(a,v)
 def use(parent,id,**kw):
  el=add(parent,'use',**kw);el.set('href','#'+id);el.set('{'+XL+'}href','#'+id);return el
 def clip(b):
  name=f'{prefix}-clip-{len(defs)}';r=add(defs,'clipPath',id=name);rect(r,b);return 'url(#'+name+')'
 # Locate original hull fill and its identical black outline.
 hull=next(e for e in body.iter(S('path')) if e.get('fill') in ['#c7c8ca','#bbbdc0'] and len(e.get('d',''))>2500)
 hull_g=add(defs,'g',id=prefix+'-hull');hull_g.append(copy.deepcopy(hull));hull_g.append(copy.deepcopy(hull.getnext()))
 rect(root,(0,0,612,792));use(root,prefix+'-original')
 def erase_hull(b):
  g=add(root,'g',clip_path=clip(b));rect(g,b);use(g,prefix+'-hull')
 def move(b,dx,dy):
  outer=add(root,'g',transform=f'translate({dx} {dy})');inner=add(outer,'g',clip_path=clip(b));use(inner,prefix+'-original')
 def restore(b):
  g=add(root,'g',clip_path=clip(b));use(g,prefix+'-original')
 if refit:
  for b in K_MASK if k else V_MASK:erase_hull(b)
  for i,(b,dx,dy) in enumerate(K_TRANS if k else V_TRANS):
   if k and i==0:
    for zone in [(512,634.5,581,678),(523,678,539,692.5),(553,678,569,692.5)]:move(zone,dx,dy)
   elif k:
    # Crop the arc separately so the edge of the upper armour circle is not copied.
    ax=(514.5,692.5,530,705.8) if i==1 else (562,692.5,580,705.8)
    move(ax,dx,dy);move((b[0],705.8,b[2],b[3]),dx,dy)
   else:move(b,dx,dy)
  if k:
   restore((260,264,291,321));restore((350,264,381,321))
 # Remove the original historical-option panels. Keep the sensor information as a
 # small original-style rating block; the chosen armour is shown on the actual hull.
 rect(root,(494,567,601,761.8) if k else (495,629.6,593.2,755.2))
 rb=(393.5,227.6,498,314.2) if k else (394.5,233.4,499.6,306.5)
 rect(root,rb);x,y,X,Y=rb
 rect(root,(x+1,y+1,X-1,y+27),'#ffffff',stroke=DARK,stroke_width=.8)
 txt(root,x+3,y+12,'SENSOR RATING',11);txt(root,x+5,y+23,str(10 if refit else 9) if k else str(8 if refit else 7),9)
 # Refit-dependent armour circles were blank on the source and described in its table.
 vals=([(282.75,369.5),(360.5,369),(145,507.67),(496.75,507.75),(321.25,612.17),(305.75,688.5)] if k else [(142.76,499.17),(494.95,499.17),(262.72,654.88),(375.94,654.88)])
 ratings=([4,4,4,4,4,5] if refit else [3,3,3,3,3,4]) if k else ([5,5,4,4] if refit else [4,4,3,3])
 for (cx,cy),rating in zip(vals,ratings):txt(root,cx,cy+3.5,rating,11,'Engravers Gothic BT',text_anchor='middle')
 if refit:
  if k:
   rect(root,(215.8,92.2,293,111.5));txt(root,216.5,100,'In Service: 1966',9);txt(root,216.5,110,'Point Value: 540',9)
  else:
   rect(root,(220.6,98.1,298,117.4));txt(root,221.3,105.5,'In Service: 2007',9);txt(root,221.3,115,'Point Value: 560',9)
 # The Kendari PDF has an unembedded title font and severely overlapping glyphs.
 # Restore a single correctly spaced title using the existing app font role.
 if k:
  rect(root,(213.5,36.6,495.6,66.2),DARK);txt(root,217.5,59.1,'Centauri Kendari Fleet Scout',20,'Badloc ICG',fill='white',textLength=274 if k else 269,lengthAdjust='spacingAndGlyphs')
  rect(root,(275,25.7,328,34.9));
  if refit:txt(root,278,32.7,'1966 Refit',7)
 else:
  if live:
   rect(root,(219.4,43.5,498.2,73.4),DARK);txt(root,224.2,65.2,'Centauri Ventrus Light Cruiser',20,'Badloc ICG',fill='white',textLength=274 if k else 269,lengthAdjust='spacingAndGlyphs')
  if refit:txt(root,351,28.4,'2007 Refit',9)
 if live:
  if k:
   rect(root,(329,18.8,497.2,33.5));txt(root,331,29.8,'Name:',10);txt(root,414,29.8,'Counter:',10);add(root,'line',x1=354,y1=31,x2=411,y2=31,stroke=DARK,stroke_width=.7);add(root,'line',x1=443,y1=31,x2=497,y2=31,stroke=DARK,stroke_width=.7)
  else:
   rect(root,(330.5,31,490,42));txt(root,331.5,39.3,'Name:',9);txt(root,411.5,39.3,'Counter:',9);add(root,'line',x1=352,y1=40.5,x2=409,y2=40.5,stroke=DARK,stroke_width=.7);add(root,'line',x1=442,y1=40.5,x2=489,y2=40.5,stroke=DARK,stroke_width=.7)
 # Show only the actual weapon cards; preserve the original card vector art.
 if k:
  if refit:
   rect(root,(503.8,79.1,594.6,234.2));move((503.8,137.0,594.5,234.1),0,-58)
  else:
   rect(root,(503.8,137.0,594.6,234.2));move((503.8,195.0,594.5,234.1),0,-58)
 else:
  if refit:
   rect(root,(506.7,89.1,592.1,145.9));move((506.8,258.1,592.1,315.3),0,-169.05)
  rect(root,(506.6,258.7,592.4,315.6))
 # Retain original icon recognition key and use fixed hit-chart nomenclature.
 if not k:
  rect(root,(43.8,224.3,103.7,231.4));txt(root,44.75,229.8,'Assault Laser' if refit else 'Tactical Laser',6.75)
 # Explicitly mark the fixed configuration without adding a variant explanation box.
 root.set('data-source',kind);root.set('data-configuration',str(1966 if k and refit else 1912 if k else 2007 if refit else 1966))
 assert root.get('viewBox')=='0 0 612 792'
 return E.tostring(root,encoding='utf-8',xml_declaration=True)

def main():
 z=zipfile.ZipFile(sys.argv[1]);out=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parent
 dest=out/'public/images';dest.mkdir(parents=True,exist_ok=True);data={};report=[]
 for kind,(member,sha) in SOURCES.items():
  src=z.read(member);assert hashlib.sha256(src).hexdigest()==sha,(member,'source differs')
  with fitz.open(stream=src,filetype='pdf') as doc:
   page=doc[0];assert tuple(page.rect)==(0,0,612,792)
   for refit in [False,True]:
    slug=kind+('-refit' if refit else '');v=3 if kind=='kendari' else 1
    for live in [True]:
     path=dest/(slug+('-live.svg' if live else f'-v{v}-schematic.svg'));path.write_bytes(place(make(page,kind,refit,live)))
    ts=tracks(page,kind=='kendari',refit);count=sum(t['boxes'] for id,t in ts.items() if not id.startswith('shuttle_'));expected={'kendari':421,'kendari-refit':409,'ventrus':420,'ventrus-refit':422}[slug];assert count==expected,(slug,count,expected)
    b=[tuple(x['rect']) for t in ts.values() for x in t['damageBoxes']];assert len(b)==len(set(b)),slug
    data[slug]=ts;report.append({'ship':slug,'hullDamageBoxes':count,'shuttleDamageBoxes':sum(t['boxes'] for id,t in ts.items() if id.startswith('shuttle_')),'weaponMounts':sum(id.startswith('weapon_') for id in ts),'sourceSHA256':sha,'exactSourceGridExtraction':True,'refitReplacementTranslation':K_TRANS if kind=='kendari' and refit else V_TRANS if refit else []})
 (out/'damage-tracks.json').write_text(json.dumps(data,separators=(',',':'))+'\n');(out/'audit.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
