"""Actual-font fighter SCS drafts from the exact local Stage 2 archive. Not acceptance."""
import hashlib, importlib.util, json, pathlib, sys, zipfile, copy, re
import fitz
from fontTools.ttLib import TTFont
import xml.etree.ElementTree as ET
root=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location("converter",root/"scripts/import-scs.py")
conv=importlib.util.module_from_spec(spec);spec.loader.exec_module(conv)
NS="{http://www.w3.org/2000/svg}"
XL="{http://www.w3.org/1999/xlink}href"
sources={
 "centauri-glaive-v2-2e-wcr":("46b40116adc62bff7430e65118b2f30cecba38337e32722b62282b79bb5d00ab",8),
 "centauri-phalan-v2-2e-wcr":("ad6e2a151afa2c23d88ed4b661b06c21af6142f2490503b543d098578924e963",12),
 "centauri-phalan-m-v2-2e-wcr":("be8091d681534451462791a86a9766f84aa75ca9ec285d2c799df8bfe0b61715",12),
 "centauri-phalan-i-v1-2e-v6":("c1678606c3eac53d71748b8b9fb287e526a1e4afc66b1efd7ef0c05450f920a2",12),
}
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest()
report={}
# Source title positions reviewed directly against the 612 x 792 originals.
# Explicit exception: discretionary Times title hyphen is replaced by the actual
# bundled Badloc title face, not certified as a Times fallback outline.
def title_label(root,text,x,y,width):
 font=TTFont(root_path/'public/fonts'/conv.OUTLINE_FONTS['Badloc ICG'][0]); cmap=font.getBestCmap(); metrics=font['hmtx'].metrics; upem=font['head'].unitsPerEm
 advances=[metrics[cmap[ord(ch)]][0]/upem for ch in text]; size=min(26.9993,width/sum(advances)); pos=[]
 for advance in advances: pos.append(x); x+=advance*size
 label=ET.SubElement(root,NS+'text',{'font-family':'Badloc ICG','font-weight':'400','font-size':str(size),'fill':'#ffffff'})
 ET.SubElement(label,NS+'tspan',{'x':' '.join(map(str,pos)),'y':str(y)}).text=text
 font.close()
root_path=root
with zipfile.ZipFile(sys.argv[1]) as z:
 for id,(digest,boxes) in sources.items():
  dest=out/id;dest.mkdir()
  pdf=z.read(id+"/source.pdf");assert sha(pdf)==digest
  geom=json.loads(z.read(id+"/geometry.json"));assert geom["sourceSha256"]==digest and geom["structureBoxesEach"]==boxes and len(geom["flights"])==8
  with fitz.open(stream=pdf,filetype="pdf") as d:
   p=d[0];assert tuple(p.rect)==(0,0,612,792)
   live=ET.fromstring(p.get_svg_image(text_as_path=False))
   outline=ET.fromstring(p.get_svg_image(text_as_path=True))
   conv.normalize_pdf_placeholders(live)
   exceptions=[]
   fonts={}
   samples={}
   for parent in list(live.iter()):
    for el in list(parent):
     if el.tag!=NS+"text":continue
     family=el.get("font-family")
     if family in conv.FONTS:
      target=conv.FONTS[family];el.set("font-family",target);el.set("font-weight","500" if family=="City" else "400")
      fonts[family]=target
      spans=["".join(t.itertext()).strip() for t in el.findall(NS+"tspan")]
      samples.setdefault(target,[]).extend(t for t in spans if len(t)>1)
     else:
      if id=='centauri-phalan-m-v2-2e-wcr' and family=='Times':
       sp=list(el);assert len(sp)==1 and sp[0].text=='\u00ad'
       el.set('font-family','Badloc ICG');el.set('font-weight','400');sp[0].text='-';exceptions.append({'face':'Times','glyph':'discretionary hyphen','embedded':False,'note':'Single unembedded title hyphen replaced by bundled Badloc at exact source origin; no fallback Times outline.'});continue
      # Each extra face is precisely one title hyphen. Keep the exact positioned
      # vector produced by the original PDF; Tahoma is embedded, Times is not.
      assert (id,family) in {("centauri-phalan-i-v1-2e-v6","Tahoma"),("centauri-phalan-m-v2-2e-wcr","Times")}
      sp=list(el);assert len(sp)==1 and sp[0].text in ("-","\u00ad")
      x=float(sp[0].get("x"));y=792+float(sp[0].get("y"))
      cand=[]
      for use in outline.iter(NS+"use"):
       if use.get("data-text")!=sp[0].text:continue
       transform=use.get("transform","");nums=[float(n) for n in re.findall(r"[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?",transform)]
       if len(nums)==6 and abs(nums[-2]-x)<.03 and abs(nums[-1]-y)<.03:cand.append(use)
      assert len(cand)==1,(id,family,len(cand))
      use=cand[0];gid=use.get(XL)[1:];path=[q for q in outline.iter(NS+"path") if q.get("id")==gid];assert len(path)==1
      defs=ET.Element(NS+"defs");live.insert(0,defs);glyph=copy.deepcopy(path[0]);glyph.set("id","source-title-hyphen");defs.append(glyph)
      glyph_use=copy.deepcopy(use);glyph_use.set(XL,"#source-title-hyphen");group=ET.Element(NS+"g")
      group.append(glyph_use);idx=list(parent).index(el);parent.remove(el);parent.insert(idx,group)
      exceptions.append({"face":family,"glyph":sp[0].text,"embedded":family=="Tahoma","note":"Original positioned source outline; Times-Roman unembedded fallback requires visual acceptance." if family=="Times" else "Original embedded Tahoma outline."})
   # Actual source cell rectangles, not just counts, must match exactly once.
   with fitz.open(stream=pdf,filetype='pdf') as source_doc:
    source_rects=[tuple(it[1].rect if it[0]=='qu' else it[1]) for draw in source_doc[0].get_drawings() for it in draw['items'] if it[0] in ('re','qu')]
   cells=[r for f in geom['flights'] for x in f['fighters'] for r in x['structureCells']+[x['droppedOut'],x['destroyed']]]
   assert len(cells)==48*(boxes+2)==len(set(map(tuple,cells)))
   assert all(any(max(abs(a-b) for a,b in zip(r,s))<=.015 for s in source_rects) for r in cells)
   data=ET.tostring(live,encoding="utf-8",xml_declaration=True)
   static,details=conv.outline_positioned_text(data,root/"public/fonts")
   (dest/"draft-live.svg").write_bytes(data);(dest/"draft-schematic.svg").write_bytes(static)
   (dest/"geometry.json").write_text(json.dumps(geom,indent=2))
   (dest/"source.png").write_bytes(z.read(id+"/source-render.png"))
   report[id]={"sourceSha256":digest,"fontMapping":fonts,"samples":{k:list(dict.fromkeys(v))[:6] for k,v in samples.items()},"exceptions":exceptions,"outlineReport":details,"liveSha256":sha(data),"staticSha256":sha(static),"visualAcceptance":"pending"}
   if id=='centauri-phalan-i-v1-2e-v6':
    hotid=id+'-hot'; hotdir=out/hotid; hotdir.mkdir();hot=copy.deepcopy(live)
    # The original refit panel supplies the exact four armour values and free thrust.
    # All source flight geometry is unchanged. Title becomes explicitly H.O.T.
    titles=[]; changed_thrust=0; changed_armour=[]
    for parent in list(hot.iter()):
     for el in list(parent):
      if el.tag!=NS+'text':continue
      family=el.get('font-family');txt=''.join(el.itertext())
      if family=='Badloc ICG' and 'Centauri Phalan' in txt:titles.append((parent,el));continue
      if family=='Engravers Gothic BT':
       for sp in el.findall(NS+'tspan'):
        if sp.text in ('2','1','11'):
         changed_armour.append(sp.text);sp.text={'2':'1','1':'0','11':'00'}[sp.text]
      if family=='City':
       for sp in el.findall(NS+'tspan'):
        if sp.text=='Free Thrust: 9':
         xs=list(map(float,sp.get('x').split()));font=TTFont(root_path/'public/fonts'/conv.OUTLINE_FONTS['City'][0]);cm=font.getBestCmap();advance=font['hmtx'].metrics[cm[ord('1')]][0]*float(el.get('font-size'))/font['head'].unitsPerEm;font.close();xs.append(xs[-1]+advance);sp.set('x',' '.join(map(str,xs)));sp.text='Free Thrust: 10';changed_thrust+=1
    assert changed_thrust==1 and sorted(changed_armour)==['1','11','2'] and len(titles)==1
    parent,el=titles[0];parent.remove(el)
    for parent in list(hot.iter()):
     for el in list(parent):
      if el.tag==NS+'g' and any(u.get(XL)=='#source-title-hyphen' for u in el.findall(NS+'use')): parent.remove(el)
    title_label(hot,'Centauri Phalan-I Heavy Interceptor (H.O.T.)',217.2404,65.8679,280)
    hotdata=ET.tostring(hot,encoding='utf-8',xml_declaration=True);hotstatic,hotdetails=conv.outline_positioned_text(hotdata,root_path/'public/fonts')
    (hotdir/'draft-live.svg').write_bytes(hotdata);(hotdir/'draft-schematic.svg').write_bytes(hotstatic);(hotdir/'geometry.json').write_text(json.dumps(geom,indent=2));(hotdir/'source.png').write_bytes(z.read(id+'/source-render.png'))
    report[hotid]={**report[id],'derivedFrom':id,'refit':{'armour':[1,0,0,0],'freeThrust':10,'pointsEach':30},'outlineReport':hotdetails,'liveSha256':sha(hotdata),'staticSha256':sha(hotstatic),'visualAcceptance':'pending'}
(out/"typography-report.json").write_text(json.dumps(report,indent=2))
print("Converted",len(report),"drafts; no acceptance or registration")
