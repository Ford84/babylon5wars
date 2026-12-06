#!/usr/bin/env python3
"""Independent original-PDF audit. Requires PyMuPDF; never writes game records.
Usage: node scripts/export-audit-subjects.mjs > subjects.json
python scripts/audit-original-sources.py --subjects subjects.json --archives /path/to/zips --output audit.json
Optional --screens browser-screens/source-visual --images audit-images --strict.
Source candidates and unverified fields are NOT acceptance. Archives may contain fan variants.
"""
import argparse, collections, hashlib, json, pathlib, re, zipfile
import fitz

def digest(b):
    return hashlib.sha256(b).hexdigest()

def index_archives(root):
    sheets, errors = [], []
    for path in sorted(pathlib.Path(root).glob("*.zip")):
        with zipfile.ZipFile(path) as archive:
            for name in archive.namelist():
                if "__MACOSX" in name or not name.lower().endswith(".pdf"):
                    continue
                try:
                    data = archive.read(name)
                    with fitz.open(stream=data, filetype="pdf") as doc:
                        for i, page in enumerate(doc):
                            txt = page.get_text()
                            sheets.append(dict(archive=path.name, member=name, page=i+1,
                                sha256=digest(data), text=txt, vector=bool(page.get_drawings()),
                                sourceGroup=("published-folder-candidate" if re.search(
                                r"Ships of the Fleet|Variants-\d|Showdowns-\d|Raiders-\d|Dilgar Invasion|Wars of the Ancients", name, re.I)
                                else "unclassified-folder")))
                except Exception as exc:
                    errors.append(dict(archive=path.name, member=name, error=str(exc)))
    return sheets, errors

def number(txt, pattern):
    matches = set(re.findall(pattern, txt, re.I|re.M))
    return int(next(iter(matches))) if len(matches)==1 else None

def datacard(txt):
    result = {}
    patterns = {
        "combatPoints":r"^\s*Point Value:\s*(\d+)\s*$",
        "serviceYear":r"^\s*In (?:Service|Svc):\s*(\d+)\s*$",
        "rammingFactor":r"^\s*Ramming Factor:\s*(\d+)\s*$",
        "jumpDelay":r"^\s*Jump Delay:\s*(\d+)\s*Turns?\s*$",
        "initiativeBonus":r"^\s*Initiative Bonus:\s*([+-]?\d+)\s*$",
        "extraPower":r"^\s*Extra Power:\s*([+-]?\d+)\s*$",
        "accelerationCost":r"^\s*Accel/Decel Cost:\s*(\d+)\s*Thrust\s*$",
    }
    for field,pattern in patterns.items():
        v=number(txt,pattern)
        if v is not None: result[field]=v
    shortage=number(txt,r"^\s*Power Shortage:\s*([+-]?\d+)\s*$")
    if shortage is not None and "extraPower" not in result: result["extraPower"]=-abs(shortage)
    for field,label in [("pivotCost","Pivot"),("rollCost","Roll")]:
        matches=set(re.findall(r"^\s*"+label+r" Cost:\s*(\d+)(?:\s*\+\s*(\d+))?\s*Thrust\s*$",txt,re.I|re.M))
        if len(matches)==1:
            a,b=next(iter(matches));result[field]=[int(a),int(b or 0)]
    for field,label in [("turnCost","Turn Cost"),("turnDelay","Turn Delay")]:
        matches=set(re.findall(r"^\s*"+label+r"\s+((?:\d+[ \t]+){11}\d+)\s*$",txt,re.M))
        if len(matches)==1: result[field]=list(map(int,next(iter(matches)).split()))
    eff=set(re.findall(r"^\s*Engine Efficiency:\s*(\d+)\s*/\s*(\d+)\s*$",txt,re.M))
    if len(eff)==1:
        a,b=next(iter(eff));result["engineEfficiency"]={"power":int(a),"thrust":int(b)}
    f=number(txt,r"^\s*Fwd/Aft Def(?:ense)?:\s*(\d+)(?:\s*\(\d+\))?\s*$")
    s=number(txt,r"^\s*Stb/Port Def(?:ense)?:\s*(\d+)(?:\s*\(\d+\))?\s*$")
    if f is not None and s is not None:result["defence"]=dict(forward=f,aft=f,port=s,starboard=s)
    fighter=number(txt,r"^\s*(\d+)\s+Fighters?\b[^\n]*$")
    if fighter is not None:result["hangar.fighters"]=fighter
    for match in re.finditer(r"^\s*Class:\s*(Capital Ship|Heavy Combat Vessel|Hvy Combat Vsl|Medium Ship|Light Combat Vessel|Lt Combat Vsl)\s*$",txt,re.I|re.M):
        label=match.group(1).lower()
        result["class"]="capital" if label.startswith("capital") else "medium" if label.startswith("medium") else "heavy_combat" if label.startswith(("heavy","hvy")) else "light_combat"
    return result

def at(record,path):
    for k in path.split("."):
        if not isinstance(record,dict):return None
        record=record.get(k)
    return record

def compare_fields(record,expected):
    return [dict(field=k,expected=v,actual=at(record,k),status="match" if at(record,k)==v else "mismatch") for k,v in expected.items()]

def source_for(record,sheets):
    source=record.get("source") or {}
    # No fuzzy filename or name-only identification, and no substitution of runtime metadata for source.
    sha=source.get("sha256")
    if not sha:return None,"missing-source-digest"
    try: page=int(source.get("page") or 1)
    except (ValueError,TypeError):return None,"invalid-source-page"
    matches=[s for s in sheets if s["sha256"]==sha and s["page"]==page]
    if not matches:return None,"source-bytes-unavailable"
    member=source.get("archiveMember")
    exact=[s for s in matches if s["member"]==member]
    return (exact or matches)[0],"digest-matched"

def source_meta(sheet):
    return {k:v for k,v in sheet.items() if k!="text"}

def open_source(root,sheet):
    with zipfile.ZipFile(pathlib.Path(root)/sheet["archive"]) as z:
        return fitz.open(stream=z.read(sheet["member"]),filetype="pdf")

def original_rectangles(page):
    """Direct vector quads/rectangles, not generated SVG or runtime tracks."""
    result=set()
    for drawing in page.get_drawings():
        for item in drawing["items"]:
            if item[0] not in ("qu","re"):continue
            rect=item[1].rect if item[0]=="qu" else item[1]
            if rect.width<2 or rect.height<2 or abs(rect.width-rect.height)>.06:continue
            # Quad bounding box is only a candidate; reject non-axis-aligned shapes.
            if item[0]=="qu":
                corners={(round(p.x,2),round(p.y,2)) for p in (item[1].ul,item[1].ur,item[1].ll,item[1].lr)}
                if len(corners)!=4 or len({x for x,y in corners})!=2 or len({y for x,y in corners})!=2:continue
            result.add(tuple(round(float(n),3) for n in rect))
    return sorted(result)

def track_rectangles(h):
    def walk(o,path=""):
        if isinstance(o,dict):
            if "rect" in o and isinstance(o["rect"],list) and len(o["rect"])==4:
                yield path,tuple(o["rect"])
            for k,v in o.items():
                if k!="rect":yield from walk(v,path+"."+k)
        elif isinstance(o,list):
            for i,v in enumerate(o):yield from walk(v,path+"."+str(i))
    yield from walk(h.get("scs",{}),"scs")
    yield from walk(h.get("smallCraftDamageTracks",{}),"smallCraftDamageTracks")
    for i,flight in enumerate(h.get("flightTracks",[])):
        for j,fighter in enumerate(flight.get("fighters",[])):
            for k,r in enumerate(fighter.get("damageBoxes",[])):
                if isinstance(r,list) and len(r)==4:yield f"flightTracks.{i}.fighters.{j}.damageBoxes.{k}",tuple(r)
            for key in ("droppedOutRect","destroyedRect"):
                r=fighter.get(key)
                if isinstance(r,list) and len(r)==4:yield f"flightTracks.{i}.fighters.{j}.{key}",tuple(r)

def geometry(h,page,tolerance=.35):
    original=original_rectangles(page)
    tracks=list(track_rectangles(h))
    hits,misses,used=[],[],set()
    for label,r in tracks:
        nearest=min(range(len(original)),key=lambda i:max(abs(a-b) for a,b in zip(r,original[i])),default=None)
        if nearest is None or max(abs(a-b) for a,b in zip(r,original[nearest]))>tolerance or nearest in used:
            misses.append(dict(path=label,rect=r))
        else:
            hits.append(label);used.add(nearest)
    sizes=collections.Counter((round(original[i][2]-original[i][0],1),round(original[i][3]-original[i][1],1)) for i in used)
    # Same-size unassigned rectangles require review; may be printed track boxes or unrelated artwork.
    unmatched=[r for i,r in enumerate(original) if i not in used and (round(r[2]-r[0],1),round(r[3]-r[1],1)) in sizes]
    return dict(runtimeBoxes=len(tracks),matched=len(hits),unmatchedRuntime=misses,unassignedSourceCandidates=unmatched,
                status="unverified" if not tracks or not original else "mismatch" if misses else "review-required" if unmatched else "coordinates-match",
                tolerancePoints=tolerance,notVerified=["system grouping","armour label assignment","firing arc semantics","3D artistic fidelity"])

ALIASES={
 "medium-plasma-cannon":["Med. Plasma Cannon","Medium Plasma Cannon"],
 "light-particle-beam":["Lt Particle Beam","Lt. Particle Beam","Light Particle Beam"],
 "improved-neutron-laser":["Improved Neutron Laser","Impr. Neutron Laser","Impr Neutron Laser","Neutron Laser (Impr.)"],
 "light-fusion-cannon":["Light Fusion Cannon","Lt Fusion Cannon","Lt. Fusion Cannon"],
 "sentinel-point-defence":["Sentinel Point Defense","Sentinel Point Defence","Sentinel"],
 "ultralight-particle-beam":["Ultralight Particle Beam","Ultra-Light Particle Beam","UL Particle Beam"],
}
def weapon_candidates(wid,w,sheets):
    aliases=ALIASES.get(wid,[w.get("name") or wid])
    p=re.compile(r"^\s*(?:"+"|".join(re.escape(x) for x in aliases)+r")\s*\n(?=\s*(?:Class:|Modes?:|Intercept Rating:|Dmg|Damage:|Effect:|Rate of Fire:))",re.M|re.I)
    found=[]
    for sheet in sheets:
        if sheet["sourceGroup"]!="published-folder-candidate":continue
        for m in p.finditer(sheet["text"]):
            text=sheet["text"][m.end():]
            lines=[]
            for line in text.splitlines()[:12]:
                if re.fullmatch(r"\s*\d+\s*",line) or line.startswith(("SPECIAL NOTES","Version","ICON RECOGNITION")):break
                lines.append(line)
                if "Rate of Fire:" in line:break
            block="\n".join(lines)
            if "Range Penalty:" not in block and "Intercept Rating:" not in block:continue
            fields={}
            cls=re.search(r"^Class:\s*([A-Za-z]+)\s*$",block,re.M)
            if cls:fields["class"]=cls[1]
            fc=re.search(r"^Fire Control:\s*([+-]?\d+|--|N/A)\s*/\s*([+-]?\d+|--|N/A)\s*/\s*([+-]?\d+|--|N/A)\s*$",block,re.I|re.M)
            if fc:fields["fireControl"]=[int(x) if re.fullmatch(r"[+-]?\d+",x) else None for x in fc.groups()]
            pen=re.search(r"^Range Penalty:\s*(-\d+)\s+per\s+(?:(\d+)\s+)?hex(?:es)?\s*$",block,re.M|re.I)
            if pen:fields.update(rangePenaltyPerHex=int(pen[1]),rangeHexesPerStep=int(pen[2] or 1))
            inter=re.search(r"^Intercept Rating:\s*(-\d+|n/a|--)\s*$",block,re.I|re.M)
            if inter:fields["intercept"]=int(inter[1]) if re.fullmatch(r"-\d+",inter[1]) else None
            dmg=re.search(r"^Damage:\s*(\d+d\d+(?:[+-]\d+)?)\s*$",block,re.M|re.I)
            if dmg:fields["damage"]=dmg[1].lower()
            rate=re.search(r"^Rate of Fire:\s*(?:1|Once) per (?:(\d+) )?turns?\s*$",block,re.I|re.M)
            if rate:fields["armingTurns"]=int(rate[1] or 1)
            if fields:found.append(dict(source=source_meta(sheet),fields=fields))
    return found

def audit_weapon(wid,w,sheets):
    candidates=weapon_candidates(wid,w,sheets)
    distinct={}
    for c in candidates:
        for k,v in c["fields"].items():
            distinct.setdefault(k,{})[json.dumps(v,sort_keys=True)]=v
    consensus={k:next(iter(v.values())) for k,v in distinct.items() if len(v)==1}
    conflicts={k:list(v.values()) for k,v in distinct.items() if len(v)>1}
    checks=compare_fields(w,consensus)
    return dict(id=wid,candidates=candidates,checks=checks,conflictingPrintedValues=conflicts,
                unverifiedFields=sorted(set(["class","fireControl","rangePenaltyPerHex","rangeHexesPerStep","intercept","damage","armingTurns","powerRequired","modes","firingOptions","specialRules"])-set(consensus)),
                status="no-matching-card" if not candidates else "review-required" if conflicts else "mismatch" if any(c["status"]=="mismatch" for c in checks) else "partial")

def compare_screen(page,screen,out):
    """Compare actual browser-captured sheet against the original PDF raster.
    This reports pixel metrics, not a fabricated pass threshold; fonts/intentional
    edits and scanned sheets require review. Geometry is checked separately.
    """
    from PIL import Image, ImageChops, ImageStat
    source=page.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
    a=Image.frombytes("RGB",(source.width,source.height),source.samples)
    b=Image.open(screen).convert("RGB").resize(a.size,Image.Resampling.LANCZOS)
    diff=ImageChops.difference(a,b)
    out.mkdir(parents=True,exist_ok=True)
    a.save(out/"original.png");b.save(out/"rendered.png");diff.save(out/"difference.png")
    grey=diff.convert("L")
    return dict(meanAbsolutePixelDifference=round(sum(ImageStat.Stat(diff).mean)/3,3),
                fractionDifferentAbove24=round(sum(grey.histogram()[25:])/(a.width*a.height),5),status="review-required")

def audit_hull(h,sheets,args):
    row=dict(id=h["id"],faction=h.get("faction"),checks=[],status="unverified")
    source,reason=source_for(h,sheets);row["identity"]=reason
    if source is None:return row
    row["source"]=source_meta(source)
    expected=datacard(source["text"])
    # Published Minbari service surcharge on these exact identified original sheets.
    # Never derive variant adjustments from the runtime points being tested.
    if h["id"]=="minbari-rolentha-v2-2e-sf2" and source["sha256"]=="616560e4deba805d0a60e18a6a152cc5888f27837c07b344ee36bf1cc35b588f":
        expected["combatPoints"]=725+75
    if h["id"]=="minbari-tradana-v1-2e-s3" and source["sha256"]=="032f906e7762f254b8db534660f85b221e553d7c61be34dc682fe5183eac171f":
        expected["combatPoints"]=525+50
    row["checks"]=compare_fields(h,expected)
    row["unverifiedFields"]=sorted(set(["combatPoints","serviceYear","rammingFactor","jumpDelay","initiativeBonus","extraPower","accelerationCost","pivotCost","rollCost","turnCost","turnDelay","engineEfficiency","defence","hangar.fighters","class","sensorStrength","weaponMounts","hitCharts","specialRules","hangar.flyers"])-set(expected))
    with open_source(args.archives,source) as d:
        p=d[source["page"]-1];row["geometry"]=geometry(h,p)
        if args.screens:
            screen=pathlib.Path(args.screens)/(h["id"]+"-sheet.png")
            if screen.is_file():row["visual"]=compare_screen(p,screen,pathlib.Path(args.images)/h["id"])
            else:row["visual"]={"status":"missing-browser-capture"}
    row["status"]="mismatch" if any(x["status"]=="mismatch" for x in row["checks"]) or row["geometry"]["status"]=="mismatch" else "partial"
    return row


def fighter_datacard(txt):
    expected={}
    for field,pattern in {
        "combatPoints":r"^\s*Point Value:\s*(\d+)\s+each\s*$",
        "serviceYear":r"^\s*In Service:\s*(\d+)\s*$",
        "rammingFactor":r"^\s*Ramming Factor:\s*(\d+)\s*$",
        "jinkingLimit":r"^\s*Jinking Limit:\s*(\d+)\s+Levels\s*$",
        "freeThrust":r"^\s*Free Thrust:\s*(\d+)\s*$",
        "initiativeBonus":r"^\s*Initiative Bonus:\s*([+-]?\d+)\s*$",
        "offensiveBonus":r"^\s*Offensive Bonus:\s*([+-]?\d+)\s*$",
        "turnCostDivisor":r"^\s*Turn Cost:\s*1/(\d+)\s+Speed\s*$",
        "turnDelay":r"^\s*Turn Delay:\s*(\d+)\s*$",
        "accelerationCost":r"^\s*Accel/Decel Cost:\s*(\d+)\s*Thrust\s*$",
        "pivotCost":r"^\s*Pivot Cost:\s*(\d+)\s*Thrust\s*$",
        "rollCost":r"^\s*Roll Cost:\s*(\d+)\s*Thrust\s*$",
    }.items():
        v=number(txt,pattern)
        if v is not None:expected[field]=v
    if "accelerationCost" in expected:expected["decelerationCost"]=expected["accelerationCost"]
    f=number(txt,r"^\s*Fwd/Aft Defense:\s*(\d+)\s*$")
    s=number(txt,r"^\s*Stb/Port Defense:\s*(\d+)\s*$")
    if f is not None and s is not None:expected["defence"]=dict(forward=f,aft=f,port=s,starboard=s)
    cls=re.search(r"^Class:\s*(Heavy|Medium|Light)\s+Fighters?\s*$",txt,re.M|re.I)
    if cls:expected["class"]=cls[1].lower()+" fighter"
    flights=set(re.findall(r"^Flight #(\d+)\s*$",txt,re.M))
    if flights:expected["flightsPerPrintedSheet"]=len(flights)
    guns=re.search(r"^Number of Guns:\s*(\d+)\s*(\(Linked\))?\s*$",txt,re.M)
    if guns:
        expected["weapon.guns"]=int(guns[1])
        if guns[2]:expected["weapon.linked"]=True
    if re.search(r"^Jammer\s*$",txt,re.M|re.I):expected["specialRules.jammer"]=True
    if re.search(r"^Gravitic drive\s*$",txt,re.M|re.I):expected["specialRules.graviticDrive"]=True
    return expected

def audit_fighter(f,sheets,args):
    source,reason=source_for(f,sheets)
    row=dict(id=f["id"],identity=reason,status="unverified")
    if source is None:return row
    expected=fighter_datacard(source["text"])
    row.update(source=source_meta(source),checks=compare_fields(f,expected),
        unverifiedFields=sorted(set(["class","combatPoints","structureBoxes","armour","serviceYear","rammingFactor","jinkingLimit","freeThrust","initiativeBonus","offensiveBonus","defence","weapon.guns","weapon.linked","weapon.damage","flightLevelCombat","firingArc"])-set(expected)))
    with open_source(args.archives,source) as d:
        page=d[source["page"]-1];row["geometry"]=geometry(f,page)
        if args.screens:
            # The model viewer uses short showcase IDs for its FCS capture.
            short=re.sub(r"^(?:minbari|centauri)-","",f["id"]).split("-v")[0]
            screen=pathlib.Path(args.screens)/(short+"-showcase-sheet.png")
            row["visual"]=compare_screen(page,screen,pathlib.Path(args.images)/f["id"]) if screen.is_file() else {"status":"missing-browser-capture"}
    row["status"]="mismatch" if any(x["status"]=="mismatch" for x in row["checks"]) or row["geometry"]["status"]=="mismatch" else "partial"
    return row

def main():
    p=argparse.ArgumentParser();p.add_argument("--archives",required=True);p.add_argument("--subjects");p.add_argument("--output",required=True)
    p.add_argument("--screens");p.add_argument("--images",default="source-visual-diffs");p.add_argument("--strict",action="store_true");a=p.parse_args()
    sheets,errors=index_archives(a.archives)
    subjects=json.loads(pathlib.Path(a.subjects).read_text()) if a.subjects else {}
    hulls=[audit_hull(h,sheets,a) for h in subjects.get("hulls",[])]
    weapons=[audit_weapon(k,w,sheets) for k,w in subjects.get("weaponCards",{}).items()]
    fighters=[audit_fighter(f,sheets,a) for f in subjects.get("fighters",[])]
    archives={}
    for s in sheets:
        x=archives.setdefault(s["archive"],dict(pages=0,documents=set(),publishedFolderPages=0,extractablePages=0))
        x["pages"]+=1;x["documents"].add(s["member"]);x["publishedFolderPages"]+=s["sourceGroup"]=="published-folder-candidate";x["extractablePages"]+=bool(s["text"].strip())
    for x in archives.values():x["documents"]=len(x["documents"])
    out=dict(archives=archives,errors=errors,subjectsProvided=bool(a.subjects),inventory=[dict(source_meta(s),datacard=datacard(s["text"])) for s in sheets],
             hulls=hulls,weapons=weapons,fighters=fighters,fullyAccepted=False,
             outstanding=["source classification and ambiguous cards","all original system grouping and arc semantics","FCS transcription","independent 3D reference review","complete rules behaviour verification"])
    pathlib.Path(a.output).write_text(json.dumps(out,indent=2)+"\n")
    print(json.dumps(dict(archives=archives,hulls=dict(collections.Counter(x["status"] for x in hulls)),weapons=dict(collections.Counter(x["status"] for x in weapons)),errors=len(errors),fullyAccepted=False),indent=2))
    # Strict mode must never silently certify partial/missing evidence.
    if a.strict:raise SystemExit(1 if not out["fullyAccepted"] else 0)

if __name__=="__main__":main()
