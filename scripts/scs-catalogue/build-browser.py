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

def write_shared_browser(catalogue):
    """Small supplement also usable with the existing source-region index offline."""
    shared=compose.component_library().shared
    rows=[]
    for e in catalogue.values():
        if not e.get("sharedPart"):
            continue
        key=e["sharedComponentId"]
        item=shared.systems[key]
        row={k:e[k] for k in ("id","kind","label","status","source","sharedComponentId")}
        row.update(image="../../"+e["source"],crop=e["viewBox"],size=[612,792],
                   tableId=compose.critical_link(e)["tableId"])
        if e.get("matchBasis")=="user-approved-custom":
            row["size"]=e["viewBox"][2:]
            row["matchBasis"]=e["matchBasis"]
        if e["sharedPart"]=="component":
            row["grid"]=item["gridReview"]
            row["icon"]={"image":"../../"+item["icon"]["source"],"crop":item["icon"]["viewBox"]}
        if e.get("weaponId"):
            row["weaponId"]=e["weaponId"]
            if e["sharedPart"]=="component":
                if item["cardStatus"]=="approved" or key in shared.approved_cards:
                    row["weaponCardId"]="shared-card-"+e["weaponId"]
                else:
                    row["status"]=item["cardStatus"]
        rows.append(row)
    (CAT/"shared-browser.js").write_text("window.SCS_SHARED="+
        json.dumps(rows,ensure_ascii=True,separators=(",",":"))+";\n"+
        "window.SCS_REJECTED_GRIDS="+json.dumps(sorted(shared.rejected))+";\n")


def main():
    with gzip.open(CAT/"source-index.json.gz","rt",encoding="utf-8") as f:index=json.load(f)
    curated=json.loads((CAT/"catalogue.json").read_text())["entries"]
    custom=json.loads((CAT/"custom-artwork.json").read_text())
    curated+=custom["entries"]
    arcs=json.loads((CAT/"arc-catalogue.json").read_text())["entries"]
    rows=[]
    catalogue=compose.catalogue()
    write_shared_browser(catalogue)
    for e in index["entries"]:
        x,y,w,h=e["viewBox"]
        if e["source"].endswith("civilian-freedom-station-2258-live.svg"):x-=144;y-=100
        row={"id":e["id"],"kind":e["kind"],"label":e.get("label",e["id"]),
             "status":e["status"],"weaponId":e.get("weaponId"),
             "image":"../../"+e["source"],"crop":[x,y,w,h],"size":[612,792],
             "source":e["source"]}
        if e.get("systemKind")=="weapon" and "shared-card-"+e["weaponId"] in catalogue:
            row["weaponCardId"]="shared-card-"+e["weaponId"]
        rows.append(row)
    for e in curated:
        _,_,w,h=e["viewBox"]
        row={"id":e["id"],"kind":e["kind"],"label":e.get("label",e["id"]),
                     "status":e.get("status","curated-source"),"weaponId":e.get("weaponId"),
                     "image":e["file"],"crop":[0,0,w,h],"size":[w,h],
                     "source":e.get("source",e["file"])}
        if e.get("iconId"): row["iconId"]=e["iconId"]
        rows.append(row)
    for ident, icon in custom["icons"].items():
        _,_,w,h=icon["viewBox"]
        rows.append({"id":ident,"kind":"weapon-icon","label":ident.replace("-"," ").title(),
                     "status":icon.get("status","custom-reviewed"),"image":icon["file"],"crop":[0,0,w,h],
                     "size":[w,h],"source":icon["file"]})
    for e in arcs:
        _,_,w,h=e["viewBox"]
        rows.append({"id":e["id"],"kind":e["kind"],"label":e["label"],
                     "status":e["status"],"image":"arcs/"+e["id"]+".svg",
                     "crop":[0,0,w,h],"size":[w,h],"source":e["source"]})
    write_critical_browser(catalogue)
    (CAT/"browser-data.js").write_text("window.SCS_CATALOGUE="+
        json.dumps(rows,ensure_ascii=True,separators=(",",":"))+";\n")

if __name__=="__main__":main()
