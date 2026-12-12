"""Actual-font fighter SCS drafts from the exact local Stage 2 archive. Not acceptance."""
import hashlib, importlib.util, json, pathlib, sys, zipfile, copy, re
import fitz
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
      glyph_use=copy.deepcopy(use);glyph_use.set(XL,"#source-title-hyphen");group=ET.Element(NS+"g",{"transform":"matrix(1 0 0 1 0 -792)"})
      group.append(glyph_use);idx=list(parent).index(el);parent.remove(el);parent.insert(idx,group)
      exceptions.append({"face":family,"glyph":sp[0].text,"embedded":family=="Tahoma","note":"Original positioned source outline; Times-Roman unembedded fallback requires visual acceptance." if family=="Times" else "Original embedded Tahoma outline."})
   data=ET.tostring(live,encoding="utf-8",xml_declaration=True)
   static,details=conv.outline_positioned_text(data,root/"public/fonts")
   (dest/"draft-live.svg").write_bytes(data);(dest/"draft-schematic.svg").write_bytes(static)
   (dest/"geometry.json").write_text(json.dumps(geom,indent=2))
   (dest/"source.png").write_bytes(z.read(id+"/source-render.png"))
   report[id]={"sourceSha256":digest,"fontMapping":fonts,"samples":{k:list(dict.fromkeys(v))[:6] for k,v in samples.items()},"exceptions":exceptions,"outlineReport":details,"liveSha256":sha(data),"staticSha256":sha(static),"visualAcceptance":"pending"}
(out/"typography-report.json").write_text(json.dumps(report,indent=2))
print("Converted",len(report),"drafts; no acceptance or registration")
