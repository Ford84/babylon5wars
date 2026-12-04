#!/usr/bin/env python3
"""Generate font-independent static SVGs from live SCS artwork, using only game fonts.
No font binaries are copied or embedded. Run with the repository public/fonts directory.
"""
import argparse, hashlib, json, re
from pathlib import Path
from lxml import etree as E
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from collections import Counter
NS='http://www.w3.org/2000/svg'; S=lambda x:'{'+NS+'}'+x
FILES={'City':'city-medium.ttf','Badloc ICG':'Badloc ICG.ttf','Engravers Gothic BT':'EngraversGothic BT Regular.ttf','Omni Black':'OmniBlackRegular.ttf','OCR-A BT':'OCR-a___.ttf','City Medium Italic':'City MediumItalic.ttf'}
SLUGS=('kendari','kendari-refit','ventrus','ventrus-refit')
NUM=lambda x:format(x,'.10g')
def coords(v):return [float(n) for n in re.split(r'[ ,]+',v.strip())] if v else []
def convert(path,output,fontdir,cache):
 root=E.parse(str(path)).getroot();assert root.get('viewBox')=='0 0 612 792'
 count=Counter(); defs=E.SubElement(root,S('defs'));root.remove(defs);root.insert(0,defs);glyph_ids={};used=set()
 def getfont(f):
  if f not in cache:
   ff=fontdir/FILES[f];font=TTFont(ff);cache[f]=(font,font.getBestCmap(),font.getGlyphSet(),font['head'].unitsPerEm,hashlib.sha256(ff.read_bytes()).hexdigest())
  used.add(f);return cache[f]
 for t in list(root.iter(S('text'))):
  family=t.get('font-family');assert family in FILES,(path,family);assert t.get('font-weight')==('500' if family=='City' else '400'),(family,t.attrib)
  font,cmap,gs,upem,_=getfont(family);sz=float(t.get('font-size'));scale=sz/upem;count[family]+=1
  group=E.Element(S('g'));group.set('data-scs-font',family)
  for attr in ('transform','fill','fill-opacity','opacity','stroke','clip-path'):
   if attr in t.attrib:group.set(attr,t.get(attr))
  def glyph(c):
   code=ord(c);name=cmap.get(code);assert name is not None,(family,repr(c),path)
   key=(family,code);advance=font['hmtx'].metrics[name][0]
   if key not in glyph_ids:
    pen=SVGPathPen(gs);gs[name].draw(pen);d=pen.getCommands();gid=f'font-outline-{len(glyph_ids)}';glyph_ids[key]=(gid,bool(d))
    if d:E.SubElement(defs,S('path'),id=gid,d=d,**{'data-scs-font':family})
   return *glyph_ids[key],advance*scale
  spans=list(t) if len(t) else [t]
  assert all(sp.tag in (S('text'),S('tspan')) and (sp is t or not len(sp)) for sp in spans),(path,t.attrib)
  for sp in spans:
   text=sp.text or '';assert text or sp is t
   if not text:continue
   xs=coords(sp.get('x') or t.get('x'));ys=coords(sp.get('y') or t.get('y'));assert len(xs) in (1,len(text)) and len(ys) in (1,len(text)),(path,text,xs,ys)
   glyphs=[glyph(c) for c in text]; advances=[a for _,_,a in glyphs]; factor=1
   if t.get('textLength'):
    assert len(xs)==1 and t.get('lengthAdjust')=='spacingAndGlyphs';factor=float(t.get('textLength'))/sum(advances)
   anchor=sp.get('text-anchor') or t.get('text-anchor') or 'start';assert anchor in ('start','middle','end')
   offset=(0 if anchor=='start' else .5 if anchor=='middle' else 1)*sum(advances)*factor
   assert len(xs)==1 or not offset
   penx=xs[0]-offset
   for i,(gid,visible,advance) in enumerate(glyphs):
    x=xs[i] if len(xs)>1 else penx;y=ys[i] if len(ys)>1 else ys[0]
    if visible:E.SubElement(group,S('use'),href='#'+gid,transform=f'translate({NUM(x)} {NUM(y)}) scale({NUM(scale*factor)} {NUM(-scale)})')
    penx+=advance*factor
  t.getparent().replace(t,group)
 assert not list(root.iter(S('text')))
 root.set('data-artwork','exact-project-font-outlines')
 output.write_bytes(E.tostring(root,encoding='utf-8',xml_declaration=True))
 return {'file':output.name,'families':dict(count),'glyphDefinitions':len(glyph_ids),'fontSHA256':{f:cache[f][-1] for f in sorted(used)},'editableTextElements':sum(count.values()),'staticTextElements':0}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--bundle',type=Path,required=True);ap.add_argument('--fonts',type=Path,required=True);args=ap.parse_args();base=args.bundle;assets=base/'public/images';cache={};audit=[]
 for slug in SLUGS:
  src=assets/(slug+'-live.svg');root=E.parse(str(src));assert root.getroot().get('viewBox')=='0 0 612 792'
  for t in root.iter(S('text')):
   assert t.get('font-family') in FILES
   # Match the explicit glyph origins in static output for manually inserted runs.
   t.set('font-kerning','none')
  root.write(str(src),encoding='utf-8',xml_declaration=True)
  dst=assets/(slug+f'-v{3 if slug.startswith("kendari") else 1}-schematic.svg');audit.append(convert(src,dst,args.fonts,cache))
 (base/'font-audit.json').write_text(json.dumps(audit,indent=2)+'\n');(base/'asset-sha256.json').write_text(json.dumps({p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(assets.glob('*.svg'))},indent=2)+'\n');print(json.dumps(audit,indent=2))
if __name__=='__main__':main()
