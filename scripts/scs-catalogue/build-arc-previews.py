"""Export the selected source arc elements as offline browser previews."""
import importlib.util
import json
import pathlib
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"
spec=importlib.util.spec_from_file_location("source_artwork",pathlib.Path(__file__).with_name("source-artwork.py"))
art=importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)
ET.register_namespace("","http://www.w3.org/2000/svg")
ET.register_namespace("xlink","http://www.w3.org/1999/xlink")

def main():
    data=json.loads((CAT/"arc-catalogue.json").read_text())
    out=CAT/"arcs"
    out.mkdir(exist_ok=True)
    for e in data["entries"]:
        reference=data.get("gridReference")
        root=art.extract_symbol(e,data["sources"][e["source"]],reference,
            data["sources"][reference["source"]] if reference else None)
        ET.ElementTree(root).write(out/(e["id"]+".svg"),encoding="utf-8",xml_declaration=True)
    print(f"Exported {len(data['entries'])} source arc previews.")

if __name__=="__main__":main()

