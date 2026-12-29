"""Verify catalogue references against the checked-in SVG sources."""
import collections
import gzip
import hashlib
import importlib.util
import json
import pathlib
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"
S="{http://www.w3.org/2000/svg}"
TAGS={S+t for t in ("path","rect","text","line","polygon","use","circle","ellipse","g")}

def main():
    with gzip.open(CAT/"source-index.json.gz","rt") as f:index=json.load(f)
    by_source=collections.defaultdict(list)
    for e in index["entries"]:by_source[e["source"]].append(e)
    count=0
    for path,expected in index["sources"].items():
        raw=(ROOT/path).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=expected:raise ValueError("Changed source: "+path)
        root=ET.fromstring(raw)
        used={n.get("id") for n in root.iter()}
        i=0
        for n in root.iter():
            if n.tag in TAGS and not n.get("id"):
                while "scscan"+str(i) in used:i+=1
                n.set("id","scscan"+str(i));i+=1
        ids={n.get("id") for n in root.iter()}
        for e in by_source[path]:
            missing=set(e["elements"])-ids
            if missing or not e["elements"]:
                raise ValueError(e["id"]+" has missing elements: "+str(missing))
            count+=1
    print(f"Verified {count} selections across {len(index['sources'])} source sheets.")

if __name__=="__main__":main()
