"""Rebuild the standard sheet shell from its pinned, original SVG."""
import argparse
import hashlib
import importlib.util
import json
import pathlib
import re
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = ROOT / "assets/scs-catalogue/templates"
S = "{http://www.w3.org/2000/svg}"
ET.register_namespace("", S[1:-1])
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")

def artwork():
    spec = importlib.util.spec_from_file_location("source_artwork", pathlib.Path(__file__).with_name("source-artwork.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def build(manifest):
    source = manifest["source"]
    ids = manifest["staticElements"] + [s["element"] for s in manifest["slots"].values()]
    root = artwork().extract(source["path"], source["sha256"], ids, manifest["page"])
    root.set("data-template-id", manifest["id"])
    root.set("data-template-version", str(manifest["version"]))
    lookup = {n.get("id"): n for n in root.iter()}
    for key, slot in manifest["slots"].items():
        node = lookup[slot["element"]]
        spans = list(node)
        if len(spans) != 1 or spans[0].tag != S+"tspan" or len(spans[0]):
            raise ValueError("Unsupported source text layout: "+key)
        span = spans[0]
        if "table" in slot:
            table=slot["table"]
            xs=list(map(float,span.get("x").split()))
            text=span.text or ""
            words=list(re.finditer(r"\S+",text))[-table["columns"]:]
            if len(xs)!=len(text) or len(words)!=table["columns"]:
                raise ValueError("Unsupported source table: "+key)
            step=xs[1]-xs[0]
            y=span.get("y").split()[0]
            span.set("x",str(xs[0]))
            span.set("y",y)
            span.text=table["label"]
            for col,word in enumerate(words):
                centre=xs[word.start()]+len(word.group())*step/2
                ET.SubElement(node,S+"tspan",{"x":str(centre),"y":y,
                    "text-anchor":"middle","data-column":str(col)})
            node.text=None
            node.set("data-slot",key)
            continue
        span.set("x", span.get("x").split()[0])
        if span.get("y"): span.set("y", span.get("y").split()[0])
        node.text = None
        span.text = slot.get("prefix", "")
        span.tail = None
        node.set("data-slot", key)
    x,y,w,h = manifest["regions"]["weaponCards"]["bounds"]
    ET.SubElement(root, S+"g", {"data-weapon-card-area": f"{x} {y} {w} {h}",
        "data-weapon-card-gap":str(manifest["regions"]["weaponCards"].get("gap",4))})
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--check", action="store_true")
    args = p.parse_args()
    m = json.loads((HERE/"standard-ship.json").read_text())
    data = build(m)
    digest = hashlib.sha256(data).hexdigest()
    if args.check:
        if data != (HERE/m["shell"]).read_bytes() or digest != m["shellSha256"]:
            raise SystemExit("Template shell or digest is stale")
    else:
        (HERE/m["shell"]).write_bytes(data)
        m["shellSha256"] = digest
        (HERE/"standard-ship.json").write_text(json.dumps(m, indent=2)+"\n")

if __name__ == "__main__":
    main()
