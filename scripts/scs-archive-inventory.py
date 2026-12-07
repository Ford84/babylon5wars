"""Independent ZIP/PDF inventory for the full source validation gate."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile
import fitz
import importlib.util

spec=importlib.util.spec_from_file_location('scs_fighters',Path(__file__).with_name('scs-fighters.py'))
fighters=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fighters)

def inventory(paths):
    result=[]
    for path in map(Path,paths):
        with zipfile.ZipFile(path) as archive:
            members=[i for i in archive.infolist() if not i.is_dir() and i.filename.lower().endswith('.pdf') and not any(p.startswith(('.', '__MACOSX')) for p in i.filename.split('/'))]
            if len({i.filename for i in members})!=len(members):
                raise ValueError('Duplicate PDF member names: '+path.name)
            rows=[]
            for member in sorted(members,key=lambda i:i.filename):
                data=archive.read(member)
                row={'file':path.name+':'+member.filename,'sha256':hashlib.sha256(data).hexdigest()}
                with fitz.open(stream=data,filetype='pdf') as doc:
                    row['pages']=len(doc)
                    row['standard']=len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792) and not doc[0].rotation
                    row['fighterPages']=[page.number+1 for page in doc if fighters.classify(page)]
                rows.append(row)
            result.append({'archive':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'pdfs':rows})
    return result

if __name__=='__main__':
    print(json.dumps(inventory(sys.argv[1:])))
