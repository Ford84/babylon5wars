"""Optional independent replay against Drive downloads named by ID or digest."""
from pathlib import Path
import fitz,hashlib,json,re,sys
from collections import defaultdict, Counter

base=Path(__file__).resolve().parents[1]
out=base/'baseline-v1'
archive=Path(sys.argv[1])
def rows(n): return list(map(json.loads,(out/(n+'.jsonl')).read_text().splitlines()))
hulls={x['id']:x for x in json.loads((base/'datasets/hulls-resolved.json').read_bytes())}
imported={x['id']:x for x in json.loads((base/'datasets/hulls-source.json').read_bytes())}
patterns={'class':'Class','serviceYear':'In Service','combatPoints':'Point Value','rammingFactor':'Ramming (?:Value|Factor)',
          'jumpDelay':'Jump Delay','initiativeBonus':'Initiative Bonus','extraPower':'Extra Power','forward':'Fwd/Aft Defen[cs]e',
          'port':'Stb/Port Defen[cs]e','engineEfficiency':'Engine Efficiency','accelerationCost':'Accel/Decel Cost',
          'pivotCost':'Pivot Cost','rollCost':'Roll Cost','turnCost':'Turn Cost','turnDelay':'Turn Delay','jinkingLimit':'Jinking Limit'}
observations=[]
checks=[]
custom=dict(id='local:constellation.pdf',sha256='b9958f0776d7d14538b4cc243fee7d5a0f0008a7bae47b1925e4e3195c5818be',
            mime='application/pdf',possible=[],configurations=sorted(i for i in hulls if 'constellation' in i))
for f in rows('sources')+[custom]:
    sha=f['sha256']
    p=next(p for p in (archive/f['id'],archive/sha,archive/(sha+'.pdf')) if p.is_file())
    assert hashlib.sha256(p.read_bytes()).hexdigest()==sha
    if f['mime']!='application/pdf': continue
    doc=fitz.open(p)
    for page in doc:
        text=page.get_text()
        values={}
        for k,label in patterns.items():
            found=re.findall(r'(?im)^\s*'+label+r'[ \t]*:[ \t]*([^\r\n]{1,60})',text)
            if found: values[k]=list(dict.fromkeys(v.strip() for v in found))
        versions=re.findall(r'(?im)^\s*Version\s+([^\r\n]{1,38})',text)
        # Keep class text as a candidate, as some weapon legends also say Class.
        observations.append(dict(id=f['id'],page=page.number+1,printedText=values,versions=versions))
        if not any(i in hulls for i in f['configurations']): continue
        rects=defaultdict(list)
        for drawing in page.get_cdrawings():
            r=drawing['rect']
            rects[round(r[0]),round(r[1])].append(r)
        for i in f['configurations']:
            if i not in hulls: continue
            h=hulls[i]
            src=imported.get(i,h)
            comparison={}
            for k in ('serviceYear','combatPoints','rammingFactor','jumpDelay','initiativeBonus','extraPower','forward','port','accelerationCost'):
                cell=values.get(k,[])
                v=src.get('defence',{}).get(k) if k in ('forward','port') else src.get(k)
                if len(cell)!=1 or not re.fullmatch(r'[+-]?\d+(?: Thrust)?',cell[0]) or type(v) not in (int,float): continue
                comparison[k]='equal' if int(cell[0].split()[0])==v else 'review'
            total=hits=0
            for s in h['scs']['systems']:
                for b in s.get('damageBoxes',[]):
                    total+=1
                    a=b.get('rect')
                    if not a: continue
                    x,y=round(a[0]),round(a[1])
                    if any(all(abs(u-v)<=0.12 for u,v in zip(a,r)) for j in range(x-1,x+2) for k in range(y-1,y+2) for r in rects.get((j,k),[])): hits+=1
            checks.append(dict(id=i,file=f['id'],page=page.number+1,comparison=comparison,layer='imported' if i in imported else 'resolved',boxes=total,boundsFound=hits))
    doc.close()
for n,a in [('printed',observations),('comparison',checks)]:
    (out/(n+'.jsonl')).write_text(''.join(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n' for x in a))
print(fitz.VersionBind,len(observations),len(checks),Counter(v for x in checks for v in x['comparison'].values()))
