import os,json,collections
from pathlib import Path
root=Path(__file__).resolve().parents[4]
base=root/'research/independent-analysis'
work=Path(os.environ['STAGE3_WORK'])
read=lambda p:list(map(json.loads,p.read_text().splitlines()))
rows=read(base/'game-data-corrections/stage3b-adjudicated-correction-register.jsonl')
comparison={r['id']:r for r in read(base/'baseline-v1/comparison.jsonl')}
sources={r['id']:r for r in read(base/'baseline-v1/sources.jsonl')}
custom=json.loads((base/'baseline-v1/custom.json').read_text())
runtime={r['id']:r for r in json.loads((work/'runtime.json').read_text())}
decisions=json.loads((work/'adjudicated.json').read_text())
assert len(rows)==len(decisions)==227
proposals=[]
for row,d in zip(rows,decisions,strict=True):
 assert row['finding']==d['finding'] and row['id']==d['id']
 c=comparison[row['id']]
 f=c['file']
 source=custom['federation-constellation-v4-2e-st'] if f.startswith('local:') else sources[f]
 d['source_reference']={'file':f,'page':c['page'],'sha256':source['sha256'],
  'url':None if f.startswith('local:') else 'https://drive.google.com/file/d/'+f+'/view'}
 d['production_paths']=row['production']
 d['production_change_authorised']=False
 if d['decision']=='previously_verified':
  d['evidence']='stage3c-independent-source-evidence.jsonl'
 if d['decision']=='custom_version_preserved':
  d['reason']='The independently inspected sheet is the parent. The named/custom runtime revision differs by design in the recorded Stage 2 draft. A parent-sheet reading cannot authorise reversal.'
 if d['decision']=='source_confirmed_routing_review':
  d['reason']='The printed combined label names a tactical laser and light particle cannon. Runtime routes the combined token to '+', '.join(sorted({k for x in d['roll_comparison'] if not x['compatible'] for k in x['candidate_systems']}))+'. Whether the other side-mounted weapon belongs in this hit band remains unresolved.'
 if d['decision']=='routing_difference_confirmed':
  d['reason']+=' The source provides a SECTION HITS table and a separate PRIMARY HITS table. The aft runtime delegates all rolls to the latter.'
 if d['decision']=='unmarked_or_unavailable':
  d['reason']='The available source does not establish a numeric armour value for this system. Retain the runtime assumption pending design authority.'
 if d['decision']=='source_unavailable_custom_derivative':
  d['reason']='The interim or derivative original is not in the accessible PDF set. The Federation parent and Confederation design are distinct. No source-authorised change.'
 if d['decision']=='source_or_mount_unavailable':
  d['reason']='The parent PDF is absent from the accessible source set. The recorded parent-to-derivative relationship cannot validate the mount geometry.'
 if d['decision']=='arc_geometry_difference':
  d['reason']='The original shaded vector sector differs from the runtime arc. The measured angles do not establish the intended hex-boundary convention. No exact gameplay change authorised.'
 if row['field'].startswith('arc/'):
  key=row['field'].split('/')[1]
  d['runtime_mount']=next((m for m in runtime[row['id']]['mounts'] if m['id']==key),None)
 if d['decision']=='confirmed_source_effective_difference':
  key=row['field'].split('/')[1]
  proposal={'finding':row['finding'],'id':row['id'],'source_reference':d['source_reference'],
   'runtime_path':row['production']['scs'],'import_path':row['production']['import'],
   'selector':{'scs.systems.id':key,'field':'armour'},'before':3,'after':4,
   'existing_proposal':'https://github.com/Ford84/babylon5wars/pull/468',
   'scope':'Synchronise the drive armour in both records only. Preserve boxes, CP, weapon armour and saved conditions.',
   'validation':'Review existing draft PR, focused source/runtime/mitigation tests and Consolidated merge gate before merge.',
   'rollback':'Revert the corresponding two armour values in the production proposal.',
   'authorised':False}
  proposals.append(proposal)
 if 'geometry_evidence' in d:
  ge=d['geometry_evidence']
  if ge.get('runtime'):
   ge['runtime'].pop('boxes',None)
assert len(proposals)==4
out=base/'game-data-corrections'
def write(name,items):
 (out/name).write_text(''.join(json.dumps(x,separators=(',',':'),ensure_ascii=False)+'\n' for x in items))
write('stage3c-source-adjudication.jsonl',decisions)
write('stage3c-correction-proposals.jsonl',proposals)
print(dict(collections.Counter(d['decision'] for d in decisions)))
