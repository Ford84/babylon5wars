import hashlib,json,pathlib,zipfile,xml.etree.ElementTree as ET
root=pathlib.Path.cwd();manifest=json.loads((root/'docs/centauri-phase9d-reviewed-hashes.json').read_text());bundles=root/'bundles'
sha=lambda b:hashlib.sha256(b).hexdigest()
N='{http://www.w3.org/2000/svg}'
with zipfile.ZipFile(root/'transfer/centauri-stage3-source-preparation.zip') as archive:
 for id,data,live,static,font,year,points,count in manifest['entries']:
  d=bundles/id
  for name,digest in [('ship.json',data),(id+'-live.svg',live),(id+'-v1-schematic.svg',static),('browser-font-review.json',font)]:
   assert sha((d/name).read_bytes())==digest,(id,name)
  record=json.loads((d/'ship.json').read_text())
  base='centauri-strela-v3-2e-wcr' if 'strela' in id else 'centauri-equata-v1-2e-v6'
  pdf=archive.read(base+'/source.pdf');assert sha(pdf)==record['source']['sha256']
  assert record['combatPoints']==points and record['servicePeriod']['start']==year
  assert sum(s['boxes'] for s in record['scs']['systems'])+sum(map(len,record['smallCraftDamageTracks']['ordinaryShuttles']))==count
  fonts=json.loads((d/'browser-font-review.json').read_text())
  assert fonts['id']==id and set(fonts['fonts'])=={'City','Badloc ICG','Engravers Gothic BT','Omni Black','OCR-A BT'}
  expected={'City':'CityMedium','Badloc ICG':'BadlocICG','Engravers Gothic BT':'EngraversGothicBT-Regular','Omni Black':'OmniBlack','OCR-A BT':'OCRAbyBT-Regular'}
  for family,ps in expected.items():assert fonts['fonts'][family]['postscriptNames']==[ps]
  (d/'source.pdf').write_bytes(pdf)
  note=f"Original {record['source']['archiveMember']} page 1 and exact source fingerprint; corrected source-vector reconstruction independently inspected in run {manifest['reviewRun']} artifact {manifest['artifact']}. {count} cells checked at 2x in both browser renders. Five original font identities confirmed, all text uses bundled custom fonts. Source refit panels relocated without scaling and original active weapon cards retained. The 33%/10% nested limits and Rare restriction follow the existing shared fleet rules. No model; use tactical token."
  (d/'source-review.json').write_text(json.dumps({'sourceSha256':sha(pdf),'sourceReview':note},indent=2)+'\n')
  strela='strela' in id
  required=[
   {'family':'City','role':'body and datacard','samples':['In Service: '+str(year),'Point Value: '+str(points)]},
   {'family':'Badloc ICG','role':'title and name/counter','samples':['Centauri Strela Light Jump Ship' if strela else 'Centauri Equata Intruder','Counter:']},
   {'family':'OCR-A BT','role':'movement chart','samples':['Speed','Turn Cost' if strela else 'TurnCost','Turn Delay' if strela else 'TurnDelay']},
   {'family':'Engravers Gothic BT','role':'armour and system ratings','samples':['3','4','6']},
   {'family':'Omni Black','role':'section labels and weapon mount numbers','samples':['FORWARD','PRIMARY','AFT']}]
  texts={}
  for node in ET.parse(d/(id+'-live.svg')).iter(N+'text'):
   texts[node.get('font-family')]=texts.get(node.get('font-family'),'')+''.join(node.itertext())
  for f in required:
   assert all(sample in texts[f['family']] for sample in f['samples']),(id,f)
  dest=root/'docs/historical-scs/typography'/(id+'.json')
  dest.write_text(json.dumps({'sourceSha256':sha(pdf),'sourceReview':note,'requiredFonts':required},indent=2)+'\n')
  # Verify the reviewed draft bytes above before normalising extraction-only
  # measurements. Keep the exact raw measurements in the canonical source
  # citation; never alter the reviewed executable bearing or coverage.
  for mount in record['weaponMounts']:
   arc=mount['arc']
   raw={k:arc.pop(k) for k in ('rawStart','rawEnd','rawCoverage','sourcePathSequence')}
   assert isinstance(raw['sourcePathSequence'],int)
   assert all(isinstance(raw[k],(float,int)) for k in ('rawStart','rawEnd','rawCoverage'))
   for k in ('Start','End'):
    assert abs((raw['raw'+k]-arc[k.lower()]+180)%360-180)<=9,(id,mount['mountNumber'],k)
   assert abs(raw['rawCoverage']-arc['coverageDegrees'])<=18
   arc['source']+='; exact source extraction '+json.dumps(raw,sort_keys=True,separators=(',',':'))
  (d/'ship.json').write_text(json.dumps(record,indent=2)+'\n')

assert {d.name for d in bundles.iterdir() if d.is_dir()}=={e[0] for e in manifest['entries']}
# The canonical batch importer processes directory names lexically and sees
# previously prepared records. Order parent hulls before all dependants,
# without changing the actual hull IDs or the reviewed asset filenames.
order=[e[0] for e in manifest['entries']]
assert order==['centauri-strela-v3-2e-wcr','centauri-strela-v3-2e-wcr-2003','centauri-strela-v3-2e-wcr-2008','centauri-equata-v1-2e-v6','centauri-equata-v1-2e-v6-2008']
for i,id in enumerate(order):
 (bundles/id).rename(bundles/(f'{i+1:02d}-'+id))
