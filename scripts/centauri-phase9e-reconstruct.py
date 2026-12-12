"""Rebuild the three standalone Showdowns-5 vector SCSs from the exact local
Centauri archive. Source files and fonts are not embedded in Git or exported.
Run from the repository: python scripts/centauri-phase9e-reconstruct.py
 /path/to/centauri_official.zip bundles
Then run scripts/centauri-phase9b-artwork-browser.mjs for live/static review.
No registration or source-acceptance receipt is created by this script.
"""
import hashlib, importlib.util, json, pathlib, sys, zipfile
import xml.etree.ElementTree as ET
import fitz
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('scs',ROOT/'scripts/import-scs.py')
scs=importlib.util.module_from_spec(spec);spec.loader.exec_module(scs)
N='{http://www.w3.org/2000/svg}'
RECORDS=[
 ('centaurum','centauri centaurum upgraded','9c9c548e623910972d0f67e03016c118a3f6ed69f3dd6d459fe51f3d351f3b16',684,40,17),
 ('optine','centauri optine (upgraded)','2515fdc70a5eb025c8267ea0d18be15e71e44e1e6ad58a064718c25d700dc419',495,20,11),
 ('talvan','centauri talvan upgraded','af21659b6840007c25731af11310ffb1c85b63fc47322a3745a532672fa762f7',485,20,8)]
def require(ok,message):
 if not ok:raise ValueError(message)
def sha(b):return hashlib.sha256(b).hexdigest()
def reconstruct(archive,out):
 out.mkdir(parents=True,exist_ok=False)
 with zipfile.ZipFile(archive) as z:
  for slug,stem,digest,total,shuttles,mounts in RECORDS:
   id='centauri-'+slug+'-upgraded-v1-2e-s5';dest=out/id;dest.mkdir()
   pdf=z.read('Showdowns-5/'+stem+'.pdf')
   require(sha(pdf)==digest,'Original source digest mismatch '+id)
   live,report=scs.convert_bytes(pdf);root=ET.fromstring(live);edits=[]
   for a in root.iter(N+'tspan'):
    if not a.text:continue
    if slug=='optine' and a.text=='Turn Cost    1   2   2   4   5   6   7   8   9  10  11  12':
     a.text=a.text.replace('1   2   2   4','1   2   3   4');edits.append('Optine turn cost 3')
    if slug=='talvan' and '10-12:' in a.text and 'Sensors' in a.text:
     a.text=a.text.replace('10-12:','11-12:');edits.append('Talvan sensors 11–12')
    if slug=='talvan' and a.text=='1' and a.get('x')=='379.998' and a.get('y')=='-233':
     edits.append('Talvan original hangar rating 1 verified, unchanged')
   require(len(edits)=={'centaurum':0,'optine':1,'talvan':2}[slug],(id,edits))
   live=ET.tostring(root,encoding='utf-8',xml_declaration=True)
   static,outline=scs.outline_positioned_text(live,ROOT/'public/fonts')
   require(not list(ET.fromstring(static).iter(N+'text')),'Unoutlined static text')
   (dest/(id+'-live.svg')).write_bytes(live)
   (dest/(id+'-v1-schematic.svg')).write_bytes(static)
   with fitz.open(stream=pdf,filetype='pdf') as doc:
    p=doc[0];cells=[]
    for d in p.get_drawings():
     for it in d['items']:
      if it[0] not in ('re','qu'):continue
      r=it[1].rect if it[0]=='qu' else it[1]
      if abs(r.width-6.75)<.02 and abs(r.height-6.75)<.02:cells.append(tuple(r))
    require(len(cells)==len(set(cells))==total,'Source partition mismatch '+id)
    (dest/'source-render.png').write_bytes(p.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).tobytes('png'))
   (dest/'source-geometry.json').write_text(json.dumps(dict(id=id,sourceSha256=digest,sourceCells=sorted(cells),hullCells=total-shuttles,shuttleCells=shuttles,mountCountExpected=mounts,edits=edits,liveSha256=sha(live),staticSha256=sha(static),fontOutline=outline,visualAcceptance='pending-browser-review'),indent=2)+'\n')
   print(id,total,'original cells;',edits)
if __name__=='__main__':reconstruct(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))
