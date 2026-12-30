"""Build the offline visual catalogue index. No artwork is copied."""
import gzip
import json
import pathlib
import compose

ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"

def write_critical_browser(catalogue):
    registry=compose.critical_registry()
    components={}
    for entry in catalogue.values():
        link=compose.critical_link(entry)
        if link:
            components[entry["id"]]=[link["tableId"],link.get("weaponId")]
            if link.get("candidateWeaponIds"): components[entry["id"]].append(link["candidateWeaponIds"])
    data={"profiles":registry["profiles"],"components":components}
    (CAT/"critical-browser.js").write_text("window.SCS_CRITICAL_LINKS="+
        json.dumps(data,ensure_ascii=True,separators=(",",":"))+";\n")

def main():
    with gzip.open(CAT/"source-index.json.gz","rt",encoding="utf-8") as f:index=json.load(f)
    curated=json.loads((CAT/"catalogue.json").read_text())["entries"]
    generated=json.loads((CAT/"record-cards.json").read_text())
    arcs=json.loads((CAT/"arc-catalogue.json").read_text())["entries"]
    rows=[]
    catalogue=compose.catalogue()
    card_links={}
    for e in index["entries"]:
        x,y,w,h=e["viewBox"]
        if e["source"].endswith("civilian-freedom-station-2258-live.svg"):x-=144;y-=100
        row={"id":e["id"],"kind":e["kind"],"label":e.get("label",e["id"]),
             "status":e["status"],"weaponId":e.get("weaponId"),
             "image":"../../"+e["source"],"crop":[x,y,w,h],"size":[612,792],
             "source":e["source"]}
        if e.get("systemKind")=="weapon":
            key=(e.get("weaponId"),e["source"])
            if key not in card_links:
                card_links[key]=compose.weapon_attachment(e,catalogue)["weaponCardId"]
            row["weaponCardId"]=card_links[key]
        rows.append(row)
    for e in curated+generated:
        _,_,w,h=e["viewBox"]
        rows.append({"id":e["id"],"kind":e["kind"],"label":e.get("label",e["id"]),
                     "status":e.get("status","curated-source"),"weaponId":e.get("weaponId"),
                     "image":e["file"],"crop":[0,0,w,h],"size":[w,h],
                     "source":e.get("source",e["file"])})
    for e in arcs:
        _,_,w,h=e["viewBox"]
        rows.append({"id":e["id"],"kind":e["kind"],"label":e["label"],
                     "status":e["status"],"image":"arcs/"+e["id"]+".svg",
                     "crop":[0,0,w,h],"size":[w,h],"source":e["source"]})
    write_critical_browser(catalogue)
    (CAT/"browser-data.js").write_text("window.SCS_CATALOGUE="+
        json.dumps(rows,ensure_ascii=True,separators=(",",":"))+";\n")

if __name__=="__main__":main()
