import json,collections,os,sys
directory=sys.argv[1] if len(sys.argv)>1 else '/tmp'
all_differences=0
V={'forward':[(1,3,'retro_thrust'),(4,5,'plasma_accelerator'),(6,9,'twin_array'),(10,18,'forward_structure'),(19,20,'primary')],'aft':[(1,5,'main_thrust'),(6,9,'jump_drive'),(10,18,'aft_structure'),(19,20,'primary')],'primary':[(1,7,'primary_structure'),(8,10,'side_thrust'),(11,12,'sensors'),(13,15,'engine'),(16,17,'hangar'),(18,19,'reactor'),(20,20,'command')]}
L={'forward':[(1,4,'retro_thrust'),(5,10,'lightning_cannon'),(11,18,'forward_structure'),(19,20,'primary')],'aft':[(1,6,'main_thrust'),(7,8,'jump_drive'),(9,10,'em_shield'),(11,18,'aft_structure'),(19,20,'primary')],'side':[(1,5,'side_thrust'),(6,7,'em_shield'),(8,11,'lightning_cannon'),(12,18,'side_structure'),(19,20,'primary')],'primary':[(1,10,'primary_structure'),(11,12,'self_repair'),(13,14,'sensors'),(15,16,'engine'),(17,17,'hangar'),(18,19,'power_capacitor'),(20,20,'command')]}
D={'forward':[(1,4,'retro_thrust'),(5,8,'energy_mine'),(9,12,'ion_torpedo'),(13,17,'structure'),(18,20,'primary')],'aft':[(1,8,'main_thrust'),(9,14,'structure'),(15,20,'primary')],'primary':[(1,8,'side_thrust'),(9,11,'sensors'),(12,14,'engine'),(15,16,'hangar'),(17,19,'reactor'),(20,20,'command')]}
H={'forward':[(1,5,'retro_thrust'),(6,8,'missile_rack'),(9,12,'interceptor'),(13,18,'forward_structure'),(19,20,'primary')],'side':[(1,4,'side_thrust'),(5,11,'missile_rack'),(12,18,'side_structure'),(19,20,'primary')],'aft':[(1,6,'main_thrust'),(7,10,'jump_drive'),(11,13,'interceptor'),(14,18,'aft_structure'),(19,20,'primary')],'primary':[(1,10,'primary_structure'),(11,11,'standard_particle_beam'),(12,13,'reload_rack'),(14,15,'sensors'),(16,17,'engine'),(18,18,'hangar'),(19,19,'reactor'),(20,20,'command')]}
S={'primary':[(1,6,'primary_structure'),(7,9,'energy_diffuser'),(10,11,'bio_thruster'),(12,12,'self_repair'),(13,13,'slicer_beam'),(14,14,'vortex_disruptor'),(15,15,'hangar'),(16,16,'sensors'),(17,17,'reactor'),(18,18,'phasing_drive'),(19,20,'roll_again')]}
maps={'centauri-vorchan-v3-2e-sf':V,'vorlon-light-cruiser-v2-2e-sf':L,'narn-dagkar-v2-2e-sf':D,'earth-hyperion-missile-cruiser-v2-2e-sf':H,'shadow-cruiser-v2-2e-sf':S}
for n in ['ballistic-missile','ballistic-mine','vorlon','shadow-cruiser']:
 d=json.load(open(os.path.join(directory,'r6-'+n+'-ledger.json')))['ledger'];ships={s['id']:s['private_state']['trial']['libraryId'] for s in d['initial']['ships']}
 attacks={};counts=collections.Counter();issues=[]
 for st in d['steps']:
  for e in st['events']:
   if e['type']=='attack_rolled':attacks[(e['turn'],e['attack']['id'])]=e['attack']['targetId']
   if e['type']=='weapons_fired':
    for a in e.get('attacks',[]):attacks[(e['turn'],a['id'])]=a['targetId']
   if e['type']=='energy_mine_damage_resolved':
    for trace in e.get('trace',[]):
     target=trace.get('targetId');chart=trace.get('chart');roll=trace.get('roll');table=maps.get(ships.get(target),{})
     if chart in ('port','starboard') and chart not in table:chart='side'
     rows=table.get(chart)
     if not rows or not isinstance(roll,int):counts['mine_unmapped']+=1;continue
     expected=next((v for lo,hi,v in rows if lo<=roll<=hi),None);counts['mine_checked']+=1
     if expected!=trace.get('token'):issues.append((target,chart,roll,trace.get('token'),expected))
   if e['type']=='location_rolled':
    target=attacks.get((e['turn'],e['attackId']));chart=e['chart'];table=maps.get(ships.get(target),{})
    if chart in ('port','starboard') and chart not in table:chart='side'
    rows=table.get(chart)
    if not rows:counts['unmapped']+=1;continue
    exp=next((v for lo,hi,v in rows if lo<=e['roll']<=hi),None)
    actual=e['token'];counts['checked']+=1
    if exp!=actual:issues.append((target,chart,e['roll'],actual,exp))
 all_differences+=len(issues)+counts['unmapped']+counts['mine_unmapped']
 print(n,dict(counts),'differences',issues)

if all_differences:sys.exit(1)
