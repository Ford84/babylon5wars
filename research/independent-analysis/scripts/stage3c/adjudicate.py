import os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[4]
W=Path(os.environ['STAGE3_WORK'])
S=Path(os.environ['STAGE3_SOURCES'])
import json,re,collections,importlib.util,pathlib
base=(ROOT/'research/independent-analysis')
load=lambda p: list(map(json.loads,open(p)))
rows=load(base/'game-data-corrections/stage3b-adjudicated-correction-register.jsonl')
v=json.load(open(str(W/'verification.json')));geo={r['finding']:r for r in json.load(open(str(W/'geometry_results.json')))}
runtime={r['id']:r for r in json.load(open(str(W/'runtime.json')))};routes=json.load(open(str(W/'routes.json')))
# Explicit label families. Alternative types remain visible in the evidence.
aliases={
 'interceptor':['interceptor_mk_i','interceptor_mk_ii','interceptor_prototype'],
 'pulse cannon':['medium_pulse_cannon'], 'particle beam':['standard_particle_beam'],
 'plasma cannon':['medium_plasma_cannon'], 'port struct':['side_structure'],
 'starboard struct':['side_structure'], 'port/stb struct':['structure','side_structure'],
 'port thrust':['side_thrust','port_thrust'], 'starboard thrust':['side_thrust','starboard_thrust'],
 'port/stb thrust':['side_thrust','port_thrust','starboard_thrust'], 'port/stbd thrust':['side_thrust'],
 'section structure':['section_structure'], 'tactical/assault laser':['laser','side_laser','tactical_assault_laser'],
 'imperial/tactical laser':['laser','tactical_assault_laser'],
 'lt particle/pulse':['light_weapon'], 'light particle/pulse':['side_weapon','light_weapon'],
 'missile rack':['class_s_missile_rack','class_a_missile_rack','class_so_missile_rack'],
 'missile rack (any)':['missile_rack'], 'missile racks #1-4':['class_l_missile_rack'],
 'missile racks #5-8':['class_l_missile_rack'], 'particle projector':['particle_weapon'],
 'lt particle beam':['particle_weapon'], 'sentinel point defense':['sentinel'],
 'cargo a/b':['cargo'], 'port/stb cargo':['cargo_side'], 'section hangar':['hangar'],
 'passengers a or b':['passengers_forward'], 'passengers c or d':['passengers_aft'],
 'em shield':['shield'], 'heavy slicer':['slicer'], 'lt. molecular slicer':['light_slicer'],
 'phasing pulse cannon':['phasing_pulse'], 'medium plasma/pulse':['forward_weapon'],
 'primary struct':['primary_structure'], 'lt pulse cannon (front)':['light_pulse_cannon'],
 'lt pulse cannon (rear)':['light_pulse_cannon'],
}
def clean(s):
 s=s.lower().strip()
 for suffix in [' target',' defensive',' limited']:
  if s.endswith(suffix):s=s[:-len(suffix)]
 return s
def canonical(s):
 s=clean(s)
 return s
def compatible(label,token,section):
 l=canonical(label)
 if l in aliases:return token in aliases[l]
 if l in ['lt pulse cannon','light pulse cannon'] and token=='light_particle_beam':
  return False # requires a documented refit note
 if l=='primary hit':return token=='primary'
 if l=='structure':return token in ['structure','primary_structure','section_structure']
 if l=='cargo':return token=='cargo'
 # Explicitly preserve the printed subtype rather than treating pulse and particle as synonyms.
 from_labels=norm(l)
 return from_labels==norm(token)
def norm(s):
 s=s.lower().replace('_',' ').replace('c & c','command').replace('c-in-c','command')
 for a,b in [('struct','structure'),('thrust','thrust'),('lt','light'),('hvy','heavy'),('std','standard'),('ep','electro pulse')]:
  s=re.sub(r'\b'+re.escape(a)+r'\b',b,s)
 s=re.sub(r'\s*\((fwd|forward|aft|side)\)$','',s)
 return re.sub('[^a-z0-9]','',s)
def expand(t,n):return [z for a,b,z,*_ in t if a<=n<=b]
def select(t,n):return expand(t,n)
out=[]
for r,vr in zip(rows,v):
 i=r['id'];n=r['finding'];field=r['field'];sec=field.split('/')[1];cl=r['stage2_class'];h=runtime[i]
 rec={'finding':n,'id':i,'field':field,'source_file':vr.get('source_file'),'source_page':vr.get('page'),'runtime_source':h['source'],'classification':cl,'decision':'review_required','correction':None}
 if n in [69,70,71,72,45]:
  rec.update(decision='previously_verified',evidence='stage3c-independent-source-evidence.jsonl')
 elif n in geo:
  g=geo[n];rec['geometry_evidence']=g
  if field.startswith('armour/'):
   ob=g.get('observed');runtime_arm=(g.get('runtime') or {}).get('armour')
   if ob and ob[0][2]!=runtime_arm:
    rec.update(decision='confirmed_source_effective_difference',reason='Printed numeric badge spatially associated with the drive; existing draft PR requires edition and visual acceptance.',correction={'path':r['production']['scs'],'system':sec,'field':'armour','before':runtime_arm,'after':ob[0][2],'also_sync':r['production']['import'],'existing_proposal':'PR #468'})
   elif not ob:rec.update(decision='unmarked_or_unavailable',reason='No independently associated printed badge; retain effective value pending design authority.')
   else:rec.update(decision='badge_agrees',reason='Spatial badge agrees with runtime.')
  else:
   ob=g.get('observed');arc=(g.get('runtime') or {}).get('arc')
   if ob and arc:
    start,sweep=ob[0][2:];err=max(abs((start-arc['start']+180)%360-180),abs((start+sweep-arc['end']+180)%360-180))
    rec.update(decision='arc_geometry_difference' if err>10 else 'arc_geometry_consistent',reason='Directed shaded vector sector compared with runtime; exact hex-boundary convention and source-to-mount assignment require review.',endpoint_error_degrees=round(err,2))
   else:rec.update(decision='source_or_mount_unavailable',reason='No independent source geometry or unambiguous mount assignment.')
 elif field.startswith('chart/'):
  chart=h['charts'].get(sec,[]);rec['runtime_chart']=chart
  if vr.get('source_file','').startswith('local:'):
   rec.update(decision='source_unavailable_custom_derivative',reason='Parent PDF hash is recorded in baseline custom.json; Confederation is a separate design. Obtain original and approved derivative specification before changing.')
  elif cl=='intentional_version_or_custom':
   rec.update(decision='custom_version_preserved',source_table=vr.get('source_table'),reason='Parent sheet is not the authority for the named Churio, 2258 or Confederation revision. Retain reviewed custom runtime; independently signed design authority required for changes.')
  elif n in [23,24]:
   rec.update(decision='verified_variant_equivalence',source_table=vr.get('source_table'),runtime_chart=h['charts'].get(sec),reason='Printed conversion note 2 replaces primary cargo bays G/H with a jump engine. Armus retains cargo G/H and Capit routes the same 13–14 band to jump_primary_centre.')
  elif n in [213,214,215]:
   rec.update(decision='verified_variant_equivalence',source_table=vr.get('source_table'),runtime_chart=h['charts'].get(sec),reason='The printed Imperial Laser / Heavy Plasma alternative follows the dated refit. Runtime mounts use Imperial Laser for the original and 1975, and Heavy Plasma Cannon for 2007.')
  elif n in [50,59]:
   br=json.load(open(W/'base-review.json'))[i]
   assert 'aft' not in br['legalSections'] and not br['forcedAftAccepted']
   rec.update(decision='inactive_chart_difference',source_table=vr.get('source_table'),runtime_chart=h['charts'].get(sec),base_section_review=br,reason='The printed SECTION HITS and PRIMARY HITS differ. The legacy aft chart delegates to primary, but aft is not a legal base section and a forced aft selection is rejected. Normal bearings select the registered sections. No active correction is justified by this unused chart alone.')
  elif n==124:
   rec.update(decision='printed_gap_requires_authority',source_table=vr.get('source_table'),runtime_chart=h['charts'].get(sec),reason='The parent sheet prints sensors 15–16, reactor 17 and C&C 19–20, leaving 18 unassigned. Runtime uses sensors 15–17 and reactor 18. No published correction for roll 18 was found.')
  elif n==138:
   rec.update(decision='verified_variant_equivalence',source_table=vr.get('source_table'),runtime_chart=h['charts'].get(sec),reason='Printed special note specifies a primary-section jammer hit on 8–9; runtime splits primary structure 1–7 and jammer 8–9.')
  elif vr.get('source_ledger_disagreement_rolls'):
   rec.update(decision='source_reading_conflict',source_table=vr['source_table'],conflicting_rolls=vr['source_ledger_disagreement_rolls'],reason='Fresh positional extraction differs from prior ledger; inspect original layout and notes before patching.')
  else:
   tab=vr['source_table'];rr=r['source_reading'];rolls=rr[1] if rr[0] in ['targets','intervals'] else list(range(1,21))
   detail=[];bad=[]
   for roll in rolls:
    ss=select(tab,roll);tt=select(chart,roll);token=tt[0] if len(tt)==1 else None
    ids=routes[i].get(sec,{}).get(token,[])
    ok=len(ss)==1 and token is not None and compatible(ss[0],token,sec) and bool(ids)
    # Explicit early-refit note in the printed sheet identifies particle beams on the early hull.
    if cl=='early_refit_target_label' and token=='light_particle_beam' and len(ss)==1 and canonical(ss[0]) in ['lt pulse cannon','light pulse cannon']:
     ok=True
    detail.append({'roll':roll,'printed':ss,'runtime_token':token,'candidate_systems':ids,'compatible':ok})
    if not ok:bad.append(roll)
   rec.update(decision='verified_label_equivalence' if not bad else 'source_confirmed_routing_review',source_table=tab,roll_comparison=detail,reason='Printed ranges and actual runtime candidate routes agree at the flagged rolls.' if not bad else 'Printed labels verified; some runtime target families or physical candidates require further adjudication.',unresolved_rolls=bad)
 out.append(rec)
json.dump(out,open(str(W/'adjudicated.json'),'w'),separators=(',',':'))
print(collections.Counter(x['decision'] for x in out))
for x in out:
 if x['decision']=='source_confirmed_routing_review':
  print(x['finding'],x['id'],[(d['printed'],d['runtime_token']) for d in x['roll_comparison'] if not d['compatible']][:2])
