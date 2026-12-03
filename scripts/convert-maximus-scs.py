"""Create the Maximus static and editable SCS from its original PDF.
Usage: python scripts/convert-maximus-scs.py SOURCE.pdf OUTPUT_DIR
Requires PyMuPDF; uses the checked-in staged ship record. No font binaries embedded.
"""
import collections, hashlib, json, re, sys, xml.etree.ElementTree as ET
from pathlib import Path
import fitz
SVG='http://www.w3.org/2000/svg'; NS='{'+SVG+'}'
XLINK='http://www.w3.org/1999/xlink'; INK='http://www.inkscape.org/namespaces/inkscape'
ET.register_namespace('',SVG); ET.register_namespace('xlink',XLINK); ET.register_namespace('inkscape',INK)
FONTS={'City':('City','500'),'EngraversGothicBT':('Engravers Gothic BT','400'),'BadlocICG':('Badloc ICG','400'),'OmniBlack':('Omni Black','400'),'OCR':('OCR-A BT','400')}
ALLOWED={'svg','g','path','text','tspan','image','defs','use','clipPath','rect','line','polygon','polyline','circle','ellipse'}
source=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
ship=json.loads((Path(__file__).resolve().parents[1]/'ship-imports/maximus/ship.json').read_text())
digest=hashlib.sha256(source.read_bytes()).hexdigest()
assert digest==ship['source']['sha256']==ship['damageDiagram']['sourceSha256']
doc=fitz.open(source); page=doc[0]; assert list(page.rect)==[0,0,612,792]
squares={tuple(round(v,3) for v in d['rect']) for d in page.get_drawings() if d['fill'] is not None and abs(d['rect'].width-6.75)<.02 and abs(d['rect'].height-6.75)<.02}
shuttle=sorted(b for b in squares if b[1]<300)
boxes=[tuple(b['rect']) for s in ship['scs']['systems'] for b in s['damageBoxes']]
assert len(ship['scs']['systems'])==19 and len(boxes)==len(set(boxes))==189 and len(shuttle)==10
assert set(boxes)==squares-set(shuttle)
static=page.get_svg_image(text_as_path=True); root=ET.fromstring(page.get_svg_image(text_as_path=False))
changes=0
for t in root.iter(NS+'text'):
    name,weight=FONTS[t.attrib['font-family']]; t.set('font-family',name); t.set('font-weight',weight)
    for span in t.iter(NS+'tspan'):
        if span.text and '\ufffd' in span.text:
            assert name=='City'; changes+=span.text.count('\ufffd'); span.text=span.text.replace('\ufffd',' ')
assert root.tag==NS+'svg' and root.get('viewBox')=='0 0 612 792'
assert len(list(root.iter(NS+'text')))==134 and changes==31
assert '\ufffd' not in ''.join(root.itertext())
for el in root.iter():
    assert el.tag.startswith(NS) and el.tag[len(NS):] in ALLOWED
    for k,v in el.attrib.items():
        local=k.split('}')[-1]
        assert not local.lower().startswith('on') and local!='style'
        if local=='href': assert re.fullmatch(r'#[\w.-]+|data:image/(?:png|jpeg);base64,[A-Za-z0-9+/=\s]+',v)
        if re.search(r'url\s*\(',v,re.I): assert re.fullmatch(r'url\(#[-\w.]+\)',v)
title=[t for t in root.iter(NS+'text') if ''.join(t.itertext())=='Centauri Maximus Defense Frigate']
assert len(title)==1 and title[0].get('font-family')=='Badloc ICG'
live=ET.tostring(root,encoding='utf-8',xml_declaration=True)
(out/'maximus-v2-schematic.svg').write_text(static,encoding='utf-8')
(out/'maximus-live.svg').write_bytes(live)
print(json.dumps({'sourceSha256':digest,'shipDamageBoxes':len(boxes),'shuttleDamageBoxes':len(shuttle),'editableTextElements':134,'correctedWhitespaceGlyphs':changes,'fonts':dict(collections.Counter(t.get('font-family') for t in root.iter(NS+'text'))),'staticSha256':hashlib.sha256(static.encode()).hexdigest(),'liveSha256':hashlib.sha256(live).hexdigest()},indent=2))
