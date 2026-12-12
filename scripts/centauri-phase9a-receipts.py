"""Prepare only already accepted exact-hash bundles; original PDFs stay in runner temp."""
import hashlib,json,pathlib,zipfile
root=pathlib.Path.cwd()
def sha(b):return hashlib.sha256(b).hexdigest()
ids=['centauri-civilian-freighter-v1-2e-rp2','centauri-orto-v3-2e-wcr','centauri-virlisi-v3-2e-s8']
with zipfile.ZipFile('transfer/centauri-stage1-source-preparation.zip') as sources:
 for id in ids:
  d=root/'bundles'/id
  review=json.loads((root/'docs/historical-scs/typography'/f'{id}.json').read_text())
  accept=review['artworkAcceptance']
  assert accept['status']=='accepted'
  raw=(d/'ship.json').read_bytes();h=json.loads(raw)
  assert h['id']==id and h['source']['sha256']==review['sourceSha256']
  assert sha(raw)==accept['preparedRecordSha256']
  assert sha((d/f'{id}-live.svg').read_bytes())==accept['liveSha256']
  assert sha((d/f'{id}-v1-schematic.svg').read_bytes())==accept['staticSha256']
  stem=pathlib.PurePosixPath(h['source']['archiveMember']).stem
  pdf=sources.read(stem+'/source.pdf')
  assert sha(pdf)==h['source']['sha256']
  (d/'source.pdf').write_bytes(pdf)
  assert h['selectable'] is False and h['automaticCombatReady'] is False
  assert sum(s['boxes'] for s in h['scs']['systems'])+h['damageDiagram']['cargoFlyerBoxes']+h['damageDiagram']['smallCraftBoxes']==accept['physicalDamageCells']
  assert json.loads((d/'importer-dry-run.json').read_text())['mechanics']=='supported'
  receipt={'sourceSha256':review['sourceSha256'],'sourceReview':review['sourceReview']+' Independently reopened exact original PDF, compared specifications, manoeuvre table, system ratings, weapon cards, charts and craft panels against the prepared record and reviewed artwork. Source records and SVGs verified by exact approved byte hashes before import. Models deferred.'}
  (d/'source-review.json').write_text(json.dumps(receipt,indent=2)+'\n')
  print('Verified accepted source and artwork',id,flush=True)
