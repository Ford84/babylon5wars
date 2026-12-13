import json,hashlib,pathlib,zipfile,sys
receipt=json.loads(pathlib.Path("docs/centauri-phase9b-reviewed-hashes.json").read_text())
def sha(data):return hashlib.sha256(data).hexdigest()
bundles=pathlib.Path("bundles")
with zipfile.ZipFile("transfer/centauri-stage1-source-preparation.zip") as archive:
 for id,stem,data,live,static,notes in receipt["entries"]:
  d=bundles/id
  for name,digest in [("ship.json",data),(id+"-live.svg",live),(id+"-v1-schematic.svg",static)]:
   assert sha((d/name).read_bytes())==digest,(id,name,"reviewed hash mismatch")
  ship=json.loads((d/"ship.json").read_text())
  pdf=archive.read(stem+"/source.pdf")
  assert sha(pdf)==ship["source"]["sha256"],id
  (d/"source.pdf").write_bytes(pdf)
  (d/"source-review.json").write_text(json.dumps({"sourceSha256":sha(pdf),"sourceReview":"Independent source and artwork inspection of the original PDF, candidate data, final static and live Chromium renders (run 49016510770, artifact 16633968800). Every active cell border checked at 2x on both renderings; actual bundled custom fonts confirmed. "+notes+" No 3D model reviewed; use tactical token."},indent=2)+"\n")
assert {d.name for d in bundles.iterdir() if d.is_dir()}=={e[0] for e in receipt["entries"]}
