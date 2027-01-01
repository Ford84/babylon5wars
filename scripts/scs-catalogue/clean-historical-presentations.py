"""Resolve explicitly printed N/A movement labels in historical presentations.

Only presentation text changes. Source records, geometry and combat data are
unchanged. Audit requires Inkscape and Pillow; apply/verify use pinned evidence.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import sys
import tempfile
import xml.etree.ElementTree as ET

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))

def module(filename):
    spec=importlib.util.spec_from_file_location(filename,HERE/filename)
    result=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result

bulk=module("migrate-bulk-sheets.py")
release=module("release-sheets.py")
ROOT=bulk.ROOT
STAGE=ROOT/"docs/scs-sheet-migration/stage-8"
AUDIT=STAGE/"printed-label-audit.json"
VISUAL=STAGE/"visual-review.json"
REGISTRY=ROOT/"shared/scs-historical-presentations.json"
METHOD="printed-na-label-and-grid-v1"
LABELS={"turnCost":"Turn Cost","turnDelay":"Turn Delay"}

def printed_labels(data):
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("Unsupported source XML")
    root=ET.fromstring(data)
    found={name:set() for name in LABELS}
    for node in root.iter(bulk.S+"text"):
        text=" ".join("".join(node.itertext()).split())
        for key,label in LABELS.items():
            match=re.fullmatch(re.escape(label)+r"\s*:\s*(.+)",text,re.IGNORECASE)
            if match: found[key].add(match[1])
    return {k:sorted(v) for k,v in found.items()}

def validate_viewer(data,ident):
    root=ET.fromstring(data)
    bulk.check_vectors(root)
    if root.get("viewBox")!="0 0 612 792": raise ValueError("Unexpected page: "+ident)
    allowed={"svg","symbol","g","path","text","tspan","defs","use","clipPath",
             "mask","rect","line","polygon","polyline","circle","ellipse","title"}
    def visit(node):
        if node.tag==bulk.S+"metadata": return
        if not node.tag.startswith(bulk.S) or node.tag.split("}")[-1] not in allowed:
            raise ValueError("Unsupported viewer element: "+ident)
        for key,value in node.attrib.items():
            name=key.split("}")[-1]
            if (name.lower().startswith("on") or name=="style"
                or (name=="href" and not re.fullmatch(r"#[-\w.]+",value))
                or (re.search(r"url\s*\(",value,re.I) and not re.fullmatch(r"url\(#[-\w.]+\)",value))):
                raise ValueError("Unsupported viewer attribute: "+ident)
        for child in node: visit(child)
    visit(root)

def candidate(plan,receipt,hull):
    source=bulk.local(plan["source"]).read_bytes()
    if bulk.sha(source)!=plan["sourceSha256"] or bulk.sha(bulk.canonical(hull))!=plan["sourceRecordSha256"]:
        raise ValueError("Source changed: "+plan["hullId"])
    notes=receipt["displayNotes"]
    allowed={"Unrecorded field: "+k for k in LABELS}
    if not notes or set(notes)-allowed:
        raise ValueError("Other display evidence requires review")
    labels=printed_labels(source)
    fields=[k for k in LABELS if "Unrecorded field: "+k in notes]
    if any(labels[k]!=["N/A"] for k in fields):
        raise ValueError("Source does not explicitly print N/A")
    baseline=bulk.build(plan,hull)
    if bulk.sha(baseline)!=receipt["svgSha256"]:
        raise ValueError("Historical candidate differs: "+plan["hullId"])
    def display(record):
        view,remaining,overrides=bulk.display_record(record)
        for key in fields:
            overrides[key]="N/A"
            # Historical records sometimes contain zero-filled placeholder
            # tables for a printed N/A. Do not display those as real values.
            overrides[key+"Table"]=[""]*12
            remaining.remove("Unrecorded field: "+key)
        if remaining: raise ValueError("Unresolved display notes")
        return view,remaining,overrides
    data=bulk.build(plan,hull,display_policy=display)
    return data,source,{k:"N/A" for k in fields}

def inputs():
    plans,report=release.inputs()
    allowed={"Unrecorded field: "+k for k in LABELS}
    ids=sorted(i for i,r in report.items() if r["displayNotes"] and set(r["displayNotes"])<=allowed)
    hulls=bulk.hulls([plans[i]["hullModule"] for i in ids])
    return plans,report,list(zip(ids,hulls))

def audit():
    plans,report,items=inputs()
    sheets={}
    with tempfile.TemporaryDirectory() as temp:
        temp=Path(temp)
        for ident,hull in items:
            plan=plans[ident]
            data,source,labels=candidate(plan,report[ident],hull)
            src=bulk.local(plan["source"])
            svg=temp/"candidate.svg";svg.write_bytes(data)
            release.render(src,temp/"source.png")
            release.render(svg,temp/"candidate.png")
            cells=[c["rect"] for c in bulk.cells(hull)]
            original=release.grid_score(temp/"source.png",cells)
            migrated=release.grid_score(temp/"candidate.png",release.transformed(cells,plan["transform"]))
            sheets[ident]={"sourceSha256":bulk.sha(source),"sourceRecordSha256":plan["sourceRecordSha256"],
                "svgSha256":bulk.sha(data),"labels":labels,"source":original,"migrated":migrated}
    return {"version":1,"method":METHOD,"sheets":sheets}

def prepare():
    plans,report,items=inputs()
    evidence=release.read(AUDIT)
    visual=release.read(VISUAL)
    if visual["version"]!=1: raise ValueError("Unsupported visual review")
    if evidence["version"]!=1 or evidence["method"]!=METHOD or set(evidence["sheets"])!={i for i,_ in items}:
        raise ValueError("Incomplete historical label audit")
    registry={"version":1,"sheets":{}};assets={}
    previous=release.read(ROOT/"shared/scs-preserved-presentations.json")["sheets"]
    for ident,hull in items:
        if ident in previous or "draft" in ident.lower(): raise ValueError("Presentation already released or draft")
        plan=plans[ident];e=evidence["sheets"][ident]
        data,source,labels=candidate(plan,report[ident],hull)
        if (e["sourceSha256"]!=bulk.sha(source) or e["sourceRecordSha256"]!=plan["sourceRecordSha256"]
            or e["svgSha256"]!=bulk.sha(data) or e["labels"]!=labels):
            raise ValueError("Historical evidence changed: "+ident)
        if not (e["source"]["cells"]>0 and e["source"]["cells"]==e["migrated"]["cells"]
                and e["source"]["poor"]==e["migrated"]["poor"]==0):
            continue
        review=visual["sheets"].get(ident)
        if not review or review["svgSha256"]!=bulk.sha(data) or not review.get("reason"):
            raise ValueError("Missing or stale visual review: "+ident)
        if review["decision"]=="hold": continue
        if review["decision"]!="release": raise ValueError("Invalid visual decision: "+ident)
        validate_viewer(data,ident)
        sheet="/images/scs-migrated/"+ident+".svg"
        registry["sheets"][ident]={"original":hull["scsImage"],"sheet":sheet,"transform":plan["transform"],
            "dataRevision":hull["dataRevision"],"sourceRecordSha256":plan["sourceRecordSha256"],
            "svgSha256":bulk.sha(data),"reviewBasis":METHOD}
        assets[ROOT/"public"/sheet.lstrip("/")]=data
    return registry,assets

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=("audit","apply","verify"))
    action=parser.parse_args().action
    if action=="audit":
        release.write(AUDIT,audit());return
    registry,assets=prepare()
    if action=="apply":
        for path,data in assets.items():
            if path.exists() and path.read_bytes()!=data: raise ValueError("Existing asset differs: "+str(path))
        for path,data in assets.items():
            path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
        release.write(REGISTRY,registry)
    else:
        if release.read(REGISTRY)!=registry: raise ValueError("Historical registry differs")
        for path,data in assets.items():
            if not path.exists() or path.read_bytes()!=data: raise ValueError("Historical asset differs: "+str(path))
    print(action,len(assets),"presentations")

if __name__=="__main__":
    main()
