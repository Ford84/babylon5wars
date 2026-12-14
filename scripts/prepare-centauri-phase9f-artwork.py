#!/usr/bin/env python3
"""Standalone standard Cestus and Dux art from exact Variants-6 sources.
No registration or review receipt. Retired panels are visually erased; active
cell coordinates are unchanged. Dux CityD special note uses original embedded
source glyph paths, rather than a substituted font.
"""
import copy, hashlib, importlib.util, json, pathlib, re, sys, zipfile
import xml.etree.ElementTree as ET
import fitz
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('scs',ROOT/'scripts/import-scs.py')
scs=importlib.util.module_from_spec(spec);spec.loader.exec_module(scs)
N='{http://www.w3.org/2000/svg}';H='{http://www.w3.org/1999/xlink}href'
sha=lambda b:hashlib.sha256(b).hexdigest()
def rect(root,r,fill='white',stroke=None,width=None):
 x,y,X,Y=r; a=dict(x=str(x),y=str(y),width=str(X-x),height=str(Y-y),fill=fill)
 if stroke:a.update(stroke=stroke,**{'stroke-width':str(width)})
 return ET.SubElement(root,N+'rect',a)
def line(root,x,y,X,Y):
 return ET.SubElement(root,N+'path',{'d':f'M{x} {y} L{X} {Y}','stroke':'#231f20','stroke-width':'.72','fill':'none'})
def overlap(a,b):return min(a[2],b[2])-max(a[0],b[0])>.01 and min(a[3],b[3])-max(a[1],b[1])>.01
def main(archive,drafts,out):
 out.mkdir(exist_ok=False)
 with zipfile.ZipFile(archive) as z:
  for slug,filename,expected,pan,card,icon in [
   ('cestus','centauri privateer cestus attack ship.pdf',267,(496.0,488.2,592.1,754.5),(506.7,202.4,592.1,315.9),(20.3,731.0,103.8,772.6)),
   ('dux','centauri privateer dux jump cruiser.pdf',446,(495.8,488.1,592,753.6),(506.7,202.3,592.1,315.7),(20.3,733.5,103.8,771.6))]:
   id=f'centauri-privateer-{slug}-v1-2e-v6';dest=out/id;dest.mkdir();h=json.loads((drafts/id/'ship.json').read_text());pdf=z.read('Variants-6/'+filename)
   assert sha(pdf)==h['source']['sha256'];cells=[b['rect'] for s in h['scs']['systems'] for b in s['damageBoxes']]+[b['rect'] for track in h['smallCraftDamageTracks']['ordinaryShuttles'] for b in track];assert len(cells)==expected
   # Source original graphics remain untouched outside these manually reviewed
   # erase rectangles. Text inside them is removed, not hidden font nodes.
   erases=[pan,card,icon];
   if slug=='cestus':erases.append((107.9,162.7,201.0,208.4))
   assert all(not overlap(r,c) for r in erases for c in cells)
   with fitz.open(stream=pdf,filetype='pdf') as doc:
    p=doc[0];orig=ET.fromstring(p.get_svg_image(text_as_path=True));
    for r in erases:p.add_redact_annot(fitz.Rect(r),fill=(1,1,1),cross_out=False)
    p.apply_redactions(images=0,graphics=0,text=0)
    # Use the converter for the remaining actual five bundled font families.
    edited=doc.tobytes();live,report=scs.convert_bytes(edited,{'CityD':'CityD'})
   root=ET.fromstring(live)
   # All remaining CityD glyphs are precisely the Dux's printed restriction.
   nodes=[(parent,e) for parent in root.iter() for e in list(parent) if e.tag==N+'text' and e.get('font-family')=='CityD']
   note=''.join(''.join(e.itertext()) for _,e in nodes)
   if slug=='dux':
    assert note=='SPECIAL NOTESRestricted Deployment (10%)',note
    for parent,e in nodes:parent.remove(e)
    uses=[e for e in orig if e.tag==N+'use' and e.get(H,'').startswith('#font_8_')]
    assert ''.join(e.get('data-text','') for e in uses)== 'SPECIAL NOTESRestricted Deployment (10%)'
    defs=ET.SubElement(root,N+'defs');needed={e.get(H)[1:] for e in uses};found=set()
    for e in orig.iter(N+'path'):
     if e.get('id') in needed:defs.append(copy.deepcopy(e));found.add(e.get('id'))
    assert found==needed
    g=ET.SubElement(root,N+'g',{'aria-label':'SPECIAL NOTES: Restricted Deployment (10%)','fill':'#231f20'})
    for e in uses:g.append(copy.deepcopy(e))
   else:assert not nodes,note
   # Close original retained weapon card and shortened icon-key border.
   line(root,507.21,card[1],591.59,card[1]);line(root,20.841,icon[1],103.196,icon[1])
   if slug=='cestus':
    # Hatch denotes the Raider-only deletion: white interiors in the standard cargo hold.
    cargo=next(s for s in h['scs']['systems'] if s['id']=='cargo')
    for b in cargo['damageBoxes']:
     x,y,X,Y=b['rect'];rect(root,(x+.75,y+.75,X-.75,Y-.75))
    # Remove four shaded inactive reactor cells; leave original icon outline.
    reactor=next(s for s in h['scs']['systems'] if s['id']=='reactor');x=min(b['rect'][0] for b in reactor['damageBoxes']);X=max(b['rect'][2] for b in reactor['damageBoxes']);y=min(b['rect'][1] for b in reactor['damageBoxes'])
    Y=max(b['rect'][3] for b in reactor['damageBoxes'])
    rect(root,(x-1.1,y-6.455-1.1,X+1.1,Y+1.1))
    for b in reactor['damageBoxes']:rect(root,b['rect'],'white','#231f20',1.44)
    # Retain the exact original active source cell coordinates and stroke.
   live=ET.tostring(root,encoding='utf-8',xml_declaration=True);static,outline=scs.outline_positioned_text(live,ROOT/'public/fonts');assert not list(ET.fromstring(static).iter(N+'text'))
   for name,b in [(id+'-live.svg',live),(id+'-v1-schematic.svg',static),('source.pdf',pdf)]: (dest/name).write_bytes(b)
   for m in h['weaponMounts']:m['arc']['source']=m['arc']['source'].replace('draft artwork placement unreviewed','original standalone base geometry retained')
   h['damageDiagram']['status']='source-vector-partition-reviewed-base'
   (dest/'ship.json').write_text(json.dumps(h,indent=2)+'\n')
   (dest/'artwork-report.json').write_text(json.dumps({'id':id,'sourceSha256':sha(pdf),'activeCells':len(cells),'eraseRegions':erases,'sourceNote':note,'outline':outline,'liveSha256':sha(live),'staticSha256':sha(static),'visualAcceptance':'pending'},indent=2)+'\n')
   print(id,len(cells),'active cells,',outline['outlinedGlyphs'],'outlined glyphs')
if __name__=='__main__':main(*map(pathlib.Path,sys.argv[1:4]))
