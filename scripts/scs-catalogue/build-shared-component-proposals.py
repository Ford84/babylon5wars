"""Propose shared artwork references without changing ship placements or approvals."""
import argparse, collections, gzip, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2])
p.add_argument('--audit',type=Path,required=True,help='Directory produced by audit-unique-artwork.py')
p.add_argument('--output',type=Path,required=True)
a=p.parse_args();root=a.root.resolve();cat=root/'assets/scs-catalogue'
index=json.load(gzip.open(cat/'source-index.json.gz'))
curated=json.loads((cat/'catalogue.json').read_text())['entries']
reviews=json.loads((cat/'component-artwork-reviews.json').read_text())['entries']
summary=json.loads((a.audit/'summary.json').read_text())
for file,key in [('source-index.json.gz','sourceIndexSha256'),('component-artwork-reviews.json','reviewFileSha256')]:
 if hashlib.sha256((cat/file).read_bytes()).hexdigest()!=summary[key]:raise SystemExit('Audit inputs changed: '+file)
rows={r['id']:r for r in json.loads((a.audit/'instances.json').read_text())}
entries={e['id']:e for e in index['entries']+curated if e['kind']=='ship-component'}
groups=collections.defaultdict(list);unresolved=[]
for ident,e in sorted(entries.items()):
 kind=e.get('systemKind');weapon=e.get('weaponId')
 if not kind or (kind=='weapon' and not weapon):
  unresolved.append(ident);continue
 key='weapon:'+weapon if kind=='weapon' else 'kind:'+kind
 groups[key].append(ident)
systems={};links={}
for key,ids in sorted(groups.items()):
 usable=[i for i in ids if rows[i]['state'] in ('candidate','complex-candidate','no-separable-symbol')]
 def rank(i):
  r=rows[i]
  return (0 if reviews.get(i,{}).get('status')=='approved' else 1,
          {'candidate':0,'complex-candidate':1,'no-separable-symbol':2}[r['state']],
          r.get('outsideExcluded',0),r.get('backgroundExcluded',0),i)
 chosen=min(usable,key=rank) if usable else None
 status=('approved-source-selection' if chosen and reviews.get(chosen,{}).get('status')=='approved'
         else 'requires-source-review' if chosen else 'no-vector-source')
 systems[key]={'kind':entries[ids[0]].get('systemKind'),'weaponId':entries[ids[0]].get('weaponId'),
               'proposedSourceComponentId':chosen,'status':status,'instanceCount':len(ids)}
 for i in ids:links[i]=key
doc={'version':1,'status':'proposal-only','sourceIndexSha256':summary['sourceIndexSha256'],
     'reviewFileSha256':summary['reviewFileSha256'],
     'systems':systems,'instanceToSystem':links,'unresolvedInstanceIds':unresolved}
a.output.parent.mkdir(parents=True,exist_ok=True)
a.output.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
print('systems',len(systems),'mapped',len(links),'unresolved',len(unresolved),
      'statuses',dict(collections.Counter(v['status'] for v in systems.values())))
