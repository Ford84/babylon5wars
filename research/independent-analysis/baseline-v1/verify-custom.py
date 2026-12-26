"""Optional raw custom-source verification using the owner's original files."""
from pathlib import Path
import hashlib,json,zipfile,sys
from xml.etree import ElementTree as ET
data=json.loads(Path(__file__).with_name('custom.json').read_text())
def get(name):
    return next(p/name for p in map(Path,sys.argv[1:]) if (p/name).is_file())
for x in data.values():
    for n,sha in {x['source']:x['sha256'],**x['related']}.items():
        assert hashlib.sha256(get(n).read_bytes()).hexdigest()==sha,n
with zipfile.ZipFile(get('Constellation_Reviewed_Editable_Source.zip')) as z:
    assert z.read('constellation.pdf')==get('constellation.pdf').read_bytes()
with zipfile.ZipFile(get('CONFEDERATION B5 wars.docx')) as z:
    doc=ET.fromstring(z.read('word/document.xml'))
    w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
    t=doc.find(w+'body').findall(w+'tbl')[18]
    text=' '.join(''.join(t.itertext()).split())
    for token in ('Constellation','1175','2247','222','+7','12 (8) [4]','19 (15) [11]','24 Turns'):
        assert token in text,token
print('Custom files, archive member and design table checked')
