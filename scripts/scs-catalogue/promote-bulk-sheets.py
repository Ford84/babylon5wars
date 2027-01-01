"""Promote explicitly reviewed bulk SCS previews into game presentations."""
import argparse
import importlib.util
import json
from pathlib import Path
import zipfile

spec=importlib.util.spec_from_file_location("bulk",Path(__file__).with_name("migrate-bulk-sheets.py"))
bulk=importlib.util.module_from_spec(spec)
spec.loader.exec_module(bulk)
ROOT=bulk.ROOT
DIR=ROOT/"docs/scs-sheet-migration/stage-5"
REGISTRY=ROOT/"shared/scs-preserved-presentations.json"


def prepare(approvals):
    plans={p["hullId"]:p for p in json.loads((DIR/"sheet-plans.json").read_text())["sheets"]}
    report={p["hullId"]:p for p in json.loads((DIR/"build-report.json").read_text())["built"]}
    registry=json.loads(REGISTRY.read_text())
    updates=[]
    with zipfile.ZipFile(DIR/"review-sheets.zip") as archive:
        for ident,evidence in approvals.items():
            if ident not in plans or ident not in report or not evidence.get("visualReview"):
                raise ValueError("Missing reviewed candidate: "+ident)
            plan,receipt=plans[ident],report[ident]
            if receipt["displayNotes"]:
                raise ValueError("Candidate has unresolved display data: "+ident)
            if evidence.get("svgSha256")!=receipt["svgSha256"]:
                raise ValueError("Review digest differs: "+ident)
            hull=bulk.hulls([plan["hullModule"]])[0]
            data=bulk.build(plan,hull)
            if bulk.sha(data)!=receipt["svgSha256"] or archive.read(ident+".svg")!=data:
                raise ValueError("Candidate differs from reviewed SVG: "+ident)
            sheet="/images/scs-migrated/"+ident+".svg"
            target=ROOT/"public"/sheet.lstrip("/")
            entry={"original":hull["scsImage"],"sheet":sheet,"transform":plan["transform"],
                   "sourceRecordSha256":plan["sourceRecordSha256"],"visualReview":evidence["visualReview"]}
            previous=registry["sheets"].get(ident)
            if previous and previous!=entry: raise ValueError("Presentation already registered: "+ident)
            if target.exists() and target.read_bytes()!=data: raise ValueError("Asset already exists: "+ident)
            registry["sheets"][ident]=entry
            updates.append((target,data))
    return registry,updates


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("approvals",type=Path,help="JSON mapping hull IDs to svgSha256 and visualReview")
    p.add_argument("--apply",action="store_true")
    args=p.parse_args()
    registry,updates=prepare(json.loads(args.approvals.read_text()))
    if args.apply:
        for target,data in updates:
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(data)
        REGISTRY.write_text(json.dumps(registry,indent=2,sort_keys=True)+"\n")
    print(json.dumps({"presentations":len(updates),"applied":args.apply}))


if __name__=="__main__": main()
