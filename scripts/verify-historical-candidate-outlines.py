"""Verify every candidate's positioned glyphs against the exact bundled game fonts.
Source-font outlines remain separate; the browser writes a comparison proof.
Does not alter approved assets or review receipts.
"""
import argparse,hashlib,importlib.util,json
from pathlib import Path
root=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('converter',Path(__file__).with_name('import-scs.py'))
converter=importlib.util.module_from_spec(spec);spec.loader.exec_module(converter)
p=argparse.ArgumentParser();p.add_argument('pack');p.add_argument('output');a=p.parse_args()
pack=Path(a.pack);dest=Path(a.output);dest.mkdir(parents=True,exist_ok=False)
manifest=json.loads((pack/'reports/stage5-verification-manifest.json').read_text());reports=[]
for e in manifest['configurations']:
 ident=e['id'];live=(pack/'artwork'/ident/'draft-live.svg').read_bytes()
 assert hashlib.sha256(live).hexdigest()==e['liveSha256'],ident
 data,report=converter.outline_positioned_text(live,root/'public/fonts')
 assert set(report['fontOutlines'])=={f['family'] for f in e['requiredFonts']},ident
 (dest/(ident+'-bundled.svg')).write_bytes(data)
 reports.append({'id':ident,'sourceLiveSha256':e['liveSha256'],'bundledStaticSha256':hashlib.sha256(data).hexdigest(),**report})
 print(ident,report['outlinedGlyphs'],'actual bundled glyphs',flush=True)
(dest/'font-provenance.json').write_text(json.dumps(reports,indent=2)+'\n')
