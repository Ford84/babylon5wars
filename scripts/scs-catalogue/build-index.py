"""Index source artwork in all live sheets. Requires Inkscape, Node and Python 3.

Selections preserve original SVG elements. Automatic selections require visual
review before use in an imported ship. Set SCS_BOUNDS_CACHE to reuse a cache.
"""
import collections
import copy
import gzip
import hashlib
import json
import os
import pathlib
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=ROOT/"assets/scs-catalogue"
S="{http://www.w3.org/2000/svg}"
ET.register_namespace("",S[1:-1])
ET.register_namespace("xlink","http://www.w3.org/1999/xlink")
ATOMS={"path","rect","text","line","polygon","use","circle","ellipse"}
TAGSET={S+t for t in ATOMS|{"g"}}

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def identified(path):
    root=ET.parse(path).getroot()
    used={n.get("id") for n in root.iter()}
    i=0
    for n in root.iter():
        if n.tag in TAGSET and not n.get("id"):
            while "scscan"+str(i) in used:i+=1
            n.set("id","scscan"+str(i));i+=1
    return root

def scan(path):
    cache=os.environ.get("SCS_BOUNDS_CACHE")
    cachefile=pathlib.Path(cache)/(path.stem+".json") if cache else None
    # Cache entries must be from this exact file and scanner version.
    digest=sha(path)
    if cachefile and cachefile.exists():
        cached=json.loads(cachefile.read_text())
        if isinstance(cached,dict) and cached.get("sha256")==digest and cached.get("version")==1:
            return cached["nodes"]
    root=identified(path)
    with tempfile.TemporaryDirectory() as tmp:
        f=pathlib.Path(tmp)/"input.svg"
        ET.ElementTree(root).write(f,encoding="utf-8",xml_declaration=True)
        result=subprocess.run(["inkscape",str(f),"--query-all"],check=True,capture_output=True,text=True)
    bounds={}
    for line in result.stdout.splitlines():
        try:
            key,x,y,w,h=line.split(",")
            bounds[key]=list(map(float,(x,y,w,h)))
        except ValueError:pass
    nodes=[]
    for n in root.iter():
        tag=n.tag.removeprefix(S)
        b=bounds.get(n.get("id"))
        if b and n.tag in TAGSET:
            text=" ".join("".join(n.itertext()).split()) if tag=="text" else ""
            d=n.get("d","") if tag=="path" else ""
            frame=tag=="rect" or (tag=="path" and len(d)<180 and
                not re.search("[CcQqSsTtAa]",d) and len(re.findall("[HhVvLl]",d))>=3)
            nodes.append([n.get("id"),tag,b,text,frame])
    if cachefile:
        cachefile.parent.mkdir(parents=True,exist_ok=True)
        cachefile.write_text(json.dumps({"version":1,"sha256":digest,"nodes":nodes},separators=(",",":")))
    return nodes

def inside(a,b,t=.65):
    x,y,w,h=a;X,Y,W,H=b
    return x-t<=X and y-t<=Y and X+W<=x+w+t and Y+H<=y+h+t

def overlap(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return min(x+w,X+W)-max(x,X)>1 and min(y+h,Y+H)-max(y,Y)>1

def rows(nodes):
    rows=[]
    for n in sorted(nodes,key=lambda n:(n[2][1]+n[2][3]/2,n[2][0])):
        cy=n[2][1]+n[2][3]/2
        row=next((r for r in rows if abs(r[0]-cy)<2.3),None)
        if row is None:rows.append([cy,[n]])
        else:row[1].append(n)
    result=[]
    for _,items in rows:
        items.sort(key=lambda n:n[2][0]);line="";end=None
        for n in items:
            if end is not None and n[2][0]-end>1.6:line+=" "
            line+=n[3];end=n[2][0]+n[2][2]
        result.append(line)
    return result

def selected(nodes,box):
    return [n[0] for n in nodes if n[1] in ATOMS and inside(box,n[2])]

def cards(nodes):
    texts=[n for n in nodes if n[1]=="text" and n[3]]
    candidates=[]
    for f in nodes:
        x,y,w,h=f[2]
        if not f[4] or not 45<=w<=180 or not 25<=h<=180:continue
        ts=[n for n in texts if inside(f[2],n[2])]
        if not ts:continue
        lines=rows(ts);joined=re.sub(r"\s+","","".join(lines)).lower()
        if joined.count("firecontrol")!=1 or not any(k in joined for k in ("damage","dmg","missiles","ammo","mode:","class:")):continue
        candidates.append((f,lines))
    candidates.sort(key=lambda c:c[0][2][2]*c[0][2][3],reverse=True)
    keep=[]
    for f,lines in candidates:
        if any(inside(k[0][2],f[2],2) and inside(f[2],k[0][2],2) for k in keep):continue
        keep.append((f,lines))
    return sorted(keep,key=lambda c:(c[0][2][1],c[0][2][0]))

def shared_frame_cards(nodes, existing):
    # Some sheets print several cards inside one column border. Use the
    # neighbouring title/class rows to crop the original shared column.
    texts=[n for n in nodes if n[1]=="text" and n[3]]
    markers=[n for n in texts if "fire control" in n[3].lower() and
             not any(inside(f[2],n[2]) for f,_ in existing)]
    results=[]
    for marker in markers:
        frames=[n for n in nodes if n[4] and 45<=n[2][2]<=180 and
                25<=n[2][3]<=500 and inside(n[2],marker[2])]
        if not frames:continue
        frame=min(frames,key=lambda n:n[2][2]*n[2][3])
        box=frame[2]
        ts=[n for n in texts if inside(box,n[2])]
        # Shared-column fallback is limited to whole text lines.
        classes=sorted((n for n in ts if n[3].lower().startswith("class:")),key=lambda n:n[2][1])
        before=[n for n in classes if n[2][1]<marker[2][1]]
        if not before:continue
        cls=before[-1]
        title_candidates=[n for n in ts if ":" not in n[3] and n[2][1]+n[2][3]<=cls[2][1]+1]
        if not title_candidates:continue
        title=max(title_candidates,key=lambda n:n[2][1])
        next_classes=[n for n in classes if n[2][1]>cls[2][1]]
        end=box[1]+box[3]
        if next_classes:
            nc=next_classes[0]
            titles=[n for n in ts if ":" not in n[3] and cls[2][1]<n[2][1] and n[2][1]+n[2][3]<=nc[2][1]+1]
            if titles:end=max(titles,key=lambda n:n[2][1])[2][1]-1
        start=title[2][1]-1
        if end-start<20 or end-start>180:continue
        crop=[box[0],start,box[2],end-start]
        if not any(inside(crop,marker[2]) for _ in [0]):continue
        if any(inside(crop,f[2]) or inside(f[2],crop) for f,_ in existing):continue
        results.append((crop,[title[3]]+[n[3] for n in ts if start<n[2][1]<end and n is not title]))
    return results

def intersecting(nodes,box):
    x,y,w,h=box
    return [n[0] for n in nodes if n[1] in ATOMS and
            min(x+w,n[2][0]+n[2][2])>=max(x,n[2][0]) and
            min(y+h,n[2][1]+n[2][3])>=max(y,n[2][1])]

def grid(s):
    boxes=s.get("damageBoxes") or []
    if not boxes:return None
    return [min(b[0] for b in boxes),min(b[1] for b in boxes),
            max(b[2] for b in boxes)-min(b[0] for b in boxes),
            max(b[3] for b in boxes)-min(b[1] for b in boxes)]

def source_for(h):
    legacy={"centauri-vorchan-v3-2e-sf":"vorchan-live.svg","centauri-vorchar-v2-2e-sf":"vorchar-live.svg"}
    name=(h.get("scsImage") or "").split("/")[-1]
    if h["id"] in legacy:name=legacy[h["id"]]
    for option in (re.sub(r"-v\d+-schematic\.svg$","-live.svg",name),name.replace("-schematic.svg","-live.svg")):
        p=ROOT/"public/images"/option
        if option.endswith("-live.svg") and p.is_file():return p
    return None

def main():
    js="""
import {HULL_PROFILES} from './shared/hull-registry.mjs';
import {federationConstellationPhotonCard} from './shared/federation-constellation-weapon-profiles.mjs';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG,PLANET_CRACKER_CARD} from './shared/weapon-catalog.mjs';
import {Y_FIGHTER_MISSILE} from './shared/weapons/y-fighter-missile.mjs';
import basic from './shared/weapons/basic-fighter-missile.mjs';
import ballistic from './shared/weapons/light-ballistic-torpedo.mjs';
import ion from './shared/weapons/light-ion-torpedo.mjs';
console.log(JSON.stringify({hulls:HULL_PROFILES.map(h=>({id:h.id,scsImage:h.scsImage,
 systems:h.scs?.systems?.map(s=>({id:s.id,kind:s.kind,weaponCardId:s.weaponCardId,
 damageBoxes:s.damageBoxes?.map(b=>b.rect)}))??[]})),
 weapons:{...STAGED_WEAPON_CATALOG,...WEAPON_CATALOG,...Object.fromEntries(
 [PLANET_CRACKER_CARD,Y_FIGHTER_MISSILE,basic,ballistic,ion,federationConstellationPhotonCard()].map(w=>[w.id,w]))}}));
"""
    data=json.loads(subprocess.check_output(["node","--input-type=module","-e",js],cwd=ROOT,text=True))
    hulls=data["hulls"]
    sources=sorted((ROOT/"public/images").glob("*-live.svg"))
    by_source=collections.defaultdict(list)
    for h in hulls:
        p=source_for(h)
        if p:by_source[p].append(h)
    def normal_name(name):
        name=re.sub(r"\bLt\b","Light",name,flags=re.I)
        name=re.sub(r"\bMed\b","Medium",name,flags=re.I)
        name=re.sub(r"\bHvy\b","Heavy",name,flags=re.I)
        return re.sub(r"[^a-z0-9]","",name.lower())
    names=collections.defaultdict(list)
    for wid,record in data["weapons"].items():
        # The Federation and Confederation cards share a printed title.
        # Resolve the Federation mount by its registered ID only.
        if wid=="federation-photon-torpedo":continue
        if record.get("name"):names[normal_name(record["name"])].append(wid)
    sources_meta={}
    entries=[]
    unmatched=[]
    card_count=component_count=0
    for p in sources:
        source=p.relative_to(ROOT).as_posix()
        nodes=scan(p)
        viewbox=ET.parse(p).getroot().get("viewBox","0 0 612 792").split()
        ox,oy=map(float,viewbox[:2])
        if ox or oy:
            nodes=[[n[0],n[1],[n[2][0]+ox,n[2][1]+oy,*n[2][2:]],n[3],n[4]] for n in nodes]
        sources_meta[source]=sha(p)
        regular=cards(nodes)
        for i,(frame,lines) in enumerate(regular,1):
            box=frame[2]
            entries.append({"id":f"card-{p.stem}-{i}","kind":"weapon-card","label":lines[0] if lines else p.stem,
                            "source":source,"viewBox":box,"elements":selected(nodes,box),
                            "status":"source-selection","text":lines})
            matches=names.get(normal_name(lines[0]),[]) if lines else []
            if len(matches)==1:
                entries[-1]["weaponId"]=matches[0]
                entries[-1]["matchBasis"]="name-only"
            card_count+=1
        for i,(box,lines) in enumerate(shared_frame_cards(nodes,regular),1):
            entries.append({"id":f"card-{p.stem}-shared-{i}","kind":"weapon-card",
                            "label":lines[0],"source":source,"viewBox":box,
                            "elements":intersecting(nodes,box),"clip":True,
                            "status":"shared-frame-review","text":lines})
            matches=names.get(normal_name(lines[0]),[])
            if len(matches)==1:
                entries[-1]["weaponId"]=matches[0]
                entries[-1]["matchBasis"]="name-only"
            card_count+=1
        for h in by_source[p]:
            grids=[(s,grid(s)) for s in h["systems"]]
            grids=[(s,[b[0]+ox,b[1]+oy,*b[2:]]) for s,b in grids if b]
            shapes=[n for n in nodes if n[1] in ("path","rect","g") and n[2][2]>2 and n[2][3]>2]
            for s,b in grids:
                possible=[n for n in shapes if inside(n[2],b) and
                    b[2]+2<=n[2][2]<=b[2]+35 and b[3]+2<=n[2][3]<=b[3]+35]
                possible.sort(key=lambda n:n[2][2]*n[2][3],reverse=True)
                good=[n for n in possible if not any(s2 is not s and overlap(n[2],b2) for s2,b2 in grids)]
                if good:
                    # Include nearby printed labels and armour where space permits.
                    box=good[0][2]
                    status="outline-selection"
                else:
                    # The structure may be part of the hull outline. Preserve
                    # the registered cell area and flag the missing outline.
                    box=b
                    status="needs-outline-review"
                x,y,w,height=box
                for pad in (8,5,3,1,0):
                    candidate=[x-pad,y-pad,w+2*pad,height+2*pad]
                    if not any(s2 is not s and overlap(candidate,b2) for s2,b2 in grids):
                        box=candidate
                        break
                # Compound PDF paths can span several components. Retain
                # intersecting source elements and clip to the selected region
                # so that outlines and labels are not silently omitted.
                elements=intersecting(nodes,box)
                clip=True
                if not elements:status="needs-source-review"
                safe=lambda v:re.sub(r"[^a-z0-9-]+","-",str(v).lower()).strip("-")
                entry={"id":f"component-{safe(h['id'])}-{safe(s['id'])}","kind":"ship-component",
                       "label":s["kind"]+" · "+s["id"],"source":source,"viewBox":box,
                       "elements":elements,"status":status,"hull":h["id"],"system":s["id"],
                       "systemKind":s["kind"]}
                if clip:entry["clip"]=True
                if s.get("weaponCardId"):entry["weaponId"]=s["weaponCardId"]
                entries.append(entry)
                component_count+=1
    for h in hulls:
        if not source_for(h):
            unmatched.append({"hull":h["id"],"reason":"No matching live SVG",
                              "systems":[s["id"] for s in h["systems"]]})
    ids=[e["id"] for e in entries]
    if len(ids)!=len(set(ids)):raise ValueError("Duplicate catalogue IDs")
    index={"version":1,"sources":sources_meta,"entries":entries,"unmatched":unmatched}
    raw=json.dumps(index,ensure_ascii=False,separators=(",",":")).encode()
    with (OUT/"source-index.json.gz").open("wb") as f:
        with gzip.GzipFile(filename="",mode="wb",fileobj=f,mtime=0,compresslevel=9) as z:z.write(raw)
    (OUT/"weapon-records.json").write_text(json.dumps(data["weapons"],ensure_ascii=False,indent=2)+"\n")
    summary={"liveSheets":len(sources),"weaponCardSelections":card_count,
             "componentSelections":component_count,"weaponRecords":len(data["weapons"]),
             "weaponRecordsWithNamedArtwork":len({e["weaponId"] for e in entries if e["kind"]=="weapon-card" and "weaponId" in e}),
             "componentStatus":dict(collections.Counter(e["status"] for e in entries if e["kind"]=="ship-component")),
             "unmatchedHulls":unmatched}
    (OUT/"index-summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(summary,ensure_ascii=False,indent=2))

if __name__=="__main__":main()
