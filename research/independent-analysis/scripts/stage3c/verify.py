import os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[4]
W=Path(os.environ['STAGE3_WORK'])
S=Path(os.environ['STAGE3_SOURCES'])
import json, re, fitz, hashlib, pathlib, sys, collections, importlib.util
root=ROOT
base=root/'research/independent-analysis'
read=lambda p:[json.loads(x) for x in open(p)]
rows=read(base/'game-data-corrections/stage3b-adjudicated-correction-register.jsonl')
comp={r['id']:r for r in read(base/'baseline-v1/comparison.jsonl')}
src={r['id']:r for r in read(base/'baseline-v1/sources.jsonl')}
rt={r['id']:r for r in json.load(open(str(W/'runtime.json')))}
old={r['id']:r for r in read(base/'certification/combat.jsonl')}
spec=importlib.util.spec_from_file_location('labels',base/'certification/labels.py');labels=importlib.util.module_from_spec(spec);spec.loader.exec_module(labels)
def norm(s):return s.replace('–','-').replace('−','-').replace('—','-')
def spatial(page):
    lines=[]
    for w in sorted(page.get_text('words'),key=lambda w:((w[1]+w[3])/2,w[0])):
        x,y,u,v,t=w[:5]; yc=(y+v)/2
        if x>100:continue
        if not lines or abs(yc-lines[-1][0])>2.2:lines.append([yc,[]])
        lines[-1][1].append((x,t))
    return [' '.join(t for _,t in sorted(ws)) for _,ws in lines]
def parse(page):
    lines=spatial(page); out={}; key=None
    for l in lines:
        l=norm(l).strip()
        h=re.match(r'^(FORWARD|SIDE|AFT|PRIMARY|SECTION|PORT|STARBOARD) HITS\b|^HIT LOCATIONS?\b',l,re.I)
        if h:
            key=(h.group(1) or 'primary').lower();out.setdefault(key,[]);continue
        m=re.match(r'^(\d{1,2})(?:\s*-\s*(\d{1,2}))?(?:\s*:\s*|\s+)(.+)$',l)
        if m and key:
            a,b=int(m[1]),int(m[2] or m[1])
            if 1<=a<=20 and 1<=b<=20:
                out[key].append([a,b,m[3]])
                if b==20:key=None
    return out
def gettable(t,section):
    return t.get(section,t.get('side',t.get('section')) if section in ('port','starboard') else t.get('section'))
def expand(t):
    return [[z for a,b,z,*_ in t if a<=i<=b] for i in range(1,21)]
def route(h,section,key):
    o=h['overrides'].get(section,{}).get(key)
    if o is None:o=h['overrides'].get(key)
    if o is not None:return o
    return [s['id'] for s in h['systems'] or [] if s['id']==key]
def matches(label,key,section):
    if labels.equivalent(label,key,section):return True
    a=labels.normal(label);b=labels.normal(key)
    # Explicit printed qualifiers and common family spellings. These only establish lexical equivalence.
    a=re.sub(r'(fwd|forward|aft|side)$','',a)
    if a==b:return True
    return False
docs={}; output=[]
for r in rows:
    i=r['id'];h=rt[i]; f=comp[i]['file'];p=comp[i]['page']; sec=r['field'].split('/')[1]
    rec={'finding':r['finding'],'id':i,'field':r['field'],'source_file':f,'page':p,'runtime_source':h['source'],'decision':'review_required'}
    if f.startswith('local:'):
        rec['reason']='Parent PDF unavailable locally; derivative mapping must be verified separately'
        rec['runtime_arc']=next((x['arc'] for x in h['mounts'] if x['id']==sec),None)
        output.append(rec);continue
    if f not in docs:
        path=S/(f+'.pdf')
        digest=hashlib.sha256(path.read_bytes()).hexdigest()
        assert digest==src[f]['sha256'],(f,digest,src[f]['sha256'])
        docs[f]=fitz.open(path)
    page=docs[f][p-1]
    if r['field'].startswith('chart/'):
        tables=parse(page);tab=gettable(tables,sec)
        legacy=old[i]['charts'].get(sec,[None,[]])[1]
        rec['runtime_chart']=h['charts'].get(sec)
        rec['source_table']=tab
        if not tab or not legacy:
            rec['reason']='No independently parsed source table for section'
        else:
            srcroll=expand(tab);oldroll=expand(legacy);runroll=expand(h['charts'].get(sec,[]))
            # Confirm each printed range and text against independent spatial extraction.
            bad=[]; exact=[]; review=[]; pairs=[]
            for n,(s,l,v) in enumerate(zip(srcroll,oldroll,runroll),1):
                if len(s)!=1 or len(l)!=1 or labels.normal(s[0])!=labels.normal(l[0]):bad.append(n)
                k=v[0] if len(v)==1 else None
                if len(s)==1 and k and matches(s[0],k,sec):exact.append(n)
                else:review.append([n,s,k])
                if k and (not pairs or pairs[-1][1]!=k):pairs.append([n,k,route(h,sec,k)])
            rec.update(source_ledger_disagreement_rolls=bad,lexically_equivalent_rolls=exact,unresolved_rolls=review,runtime_routes=pairs)
            if not bad and not review:rec.update(decision='verified_label_equivalence',reason='All 20 source rolls independently extracted and match effective target labels')
            elif not bad:rec.update(decision='source_confirmed_routing_review',reason='Printed table independently confirmed; target aliases or differing intervals need explicit routing adjudication')
            else:rec.update(reason='Independent text extraction disagrees or is incomplete; visual review required')
    elif r['field'].startswith('armour/'):
        s=next((s for s in h['systems'] if s['id']==sec),None);rec['runtime_system']=s
        rec['reason']='Spatial badge association requires visual confirmation'
    elif r['field'].startswith('arc/'):
        m=next((m for m in h['mounts'] if m['id']==sec),None);rec['runtime_mount']=m
        rec['reason']='Shaded sector requires independent graphical review'
    output.append(rec)
pathlib.Path(str(W/'verification.json')).write_text(json.dumps(output))
print(collections.Counter(x['decision'] for x in output))
print('source extraction failures',[(x['finding'],x.get('source_ledger_disagreement_rolls')) for x in output if x.get('source_ledger_disagreement_rolls')][:30])
