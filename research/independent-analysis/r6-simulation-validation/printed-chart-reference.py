import json
V={'forward':[(1,3,'retro_thrust'),(4,5,'plasma_accelerator'),(6,9,'twin_array'),(10,18,'forward_structure'),(19,20,'primary')],
'aft':[(1,5,'main_thrust'),(6,9,'jump_drive'),(10,18,'aft_structure'),(19,20,'primary')],
'primary':[(1,7,'primary_structure'),(8,10,'side_thrust'),(11,12,'sensors'),(13,15,'engine'),(16,17,'hangar'),(18,19,'reactor'),(20,20,'command')]}
P={'forward':[(1,3,'retro_thrust'),(4,7,'twin_array'),(8,18,'forward_structure'),(19,20,'primary')],
'port':[(1,3,'side_thrust'),(4,7,'battle_laser'),(8,11,'twin_array'),(12,18,'side_structure'),(19,20,'primary')],
'aft':[(1,7,'main_thrust'),(8,12,'jump_drive'),(13,18,'aft_structure'),(19,20,'primary')],
'primary':[(1,9,'primary_structure'),(10,12,'sensors'),(13,15,'engine'),(16,17,'hangar'),(18,19,'reactor'),(20,20,'command')]}
P['starboard']=P['port']
for name in ('head-on','mixed-fleet'):
 ledger=json.load(open('/tmp/r6-'+name+'-ledger.json'))['ledger']
 ships={s['id']:s['private_state']['trial']['libraryId'] for s in ledger['initial']['ships']}
 attacks={};total=0;issues=[];held=[]
 for step in ledger['steps']:
  for e in step['events']:
   if e['type']=='attack_rolled' and e.get('attack'):attacks[e['attack']['id']]=e['attack']['targetId']
   if e['type']=='weapons_fired':
    for a in e.get('attacks',[]):attacks[a['id']]=a['targetId']
   if e['type']=='location_rolled':
    target=attacks.get(e['attackId']);h=ships.get(target,'')
    chart=(P if 'primus' in h else V if 'vorchan' in h else {}).get(e['chart'])
    if not chart:held.append((e['attackId'],target,e['chart']));continue
    expect=next((v for lo,hi,v in chart if lo<=e['roll']<=hi),None);total+=1
    if expect!=e['token']:issues.append((e['attackId'],e['roll'],e['token'],expect))
 print(name,'checked',total,'held',len(held),'mismatches',issues)
