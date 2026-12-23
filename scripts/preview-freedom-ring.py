from pathlib import Path
from lxml import etree as E
import re
root=Path(__file__).resolve().parents[1]
out=root/'ring-preview'
out.mkdir(exist_ok=True)
ns='{http://www.w3.org/2000/svg}'
for variant in ('live','schematic'):
    source=root/f'public/images/civilian-freedom-station-2258-{variant}.svg'
    tree=E.parse(str(source))
    def get(id):
        matches=tree.xpath('//*[@id=$id]',id=id)
        assert len(matches)==1,(id,len(matches))
        return matches[0]
    # Preserve all component coordinates. Restore common horizontal centre.
    for id in ('orig-0','orig-1'):
        p=get(id)
        assert p.get('transform').startswith('translate(8 0)')
        p.set('transform','translate(-4 0)'+p.get('transform')[len('translate(8 0)'):])
    # Preserve the original weapon body and four damage boxes only.
    # The old symbol contains a whole neighbouring sheet clipped to a viewport.
    sym=get('refit-standard-particle-beam')
    prefixes=('M206.9998 528.75','M211.4996 553.5','M211.4996 546.75','M211.4996 540','M211.4996 533.25')
    paths=[p for p in sym.iter(ns+'path') if p.get('d','').startswith(prefixes) and p.get('transform')=='matrix(1,0,0,-1,-206,577.6667)']
    assert len(paths)==10,(variant,len(paths))
    import copy
    clean=[copy.deepcopy(p) for p in paths]
    for child in list(sym): sym.remove(child)
    for p in clean: sym.append(p)
    tree.write(str(out/source.name),encoding='utf-8',xml_declaration=True)
    print(variant,'outer ring moved -12; isolated 10 original weapon paths; all other positions retained')
