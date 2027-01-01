"""Generate and lay out d20 SCS hit charts from explicit source ranges or weights."""
import copy
from fractions import Fraction
import json
import re
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
SECTIONS=("forward","port","starboard","aft","primary")

def check_rows(rows):
    if not isinstance(rows,list) or not rows: raise ValueError("Expected hit-chart rows")
    next_roll=1
    for row in rows:
        if not isinstance(row,list) or len(row)!=3: raise ValueError("Expected [first,last,system] rows")
        lo,hi,token=row
        if type(lo) is not int or type(hi) is not int or lo!=next_roll or not lo<=hi<=20:
            raise ValueError("Hit-chart ranges must cover 1–20 without gaps or overlaps")
        if not isinstance(token,str) or not token: raise ValueError("Invalid hit-chart system")
        next_roll=hi+1
    if next_roll!=21: raise ValueError("Hit-chart ranges must cover 1–20")
    return rows

def weight(value):
    if isinstance(value,bool): raise ValueError("Invalid allocation weight")
    try: w=Fraction(str(value))
    except (ValueError,ZeroDivisionError,TypeError): raise ValueError("Invalid allocation weight") from None
    if w<=0: raise ValueError("Allocation weights must be positive")
    return w

def allocate(items, fixed):
    """Largest remainders, with at least one roll per listed system."""
    if not isinstance(items,list) or not items: raise ValueError("Allocation needs systems")
    taken=set()
    for row in fixed:
        if not isinstance(row,list) or len(row)!=3: raise ValueError("Invalid fixed range")
        lo,hi,token=row
        if type(lo) is not int or type(hi) is not int or not 1<=lo<=hi<=20 or not isinstance(token,str) or not token:
            raise ValueError("Invalid fixed range")
        cells=set(range(lo,hi+1))
        if taken & cells: raise ValueError("Fixed ranges overlap")
        taken.update(cells)
    # Fixed ranges may split the free rolls into several runs. Allocate in
    # declared order across the remaining rolls and retain any split intervals.
    free=[n for n in range(1,21) if n not in taken]
    ids=[]; weights=[]
    for item in items:
        if not isinstance(item,dict) or not isinstance(item.get("id"),str) or not item["id"]:
            raise ValueError("Each allocation needs a system ID")
        if item["id"] in ids: raise ValueError("Duplicate allocated system")
        ids.append(item["id"]); weights.append(weight(item.get("weight",1)))
    if len(free)<len(ids): raise ValueError("Too few free rolls for the allocated systems")
    total=sum(weights)
    quotas=[len(free)*w/total for w in weights]
    counts=[int(q) for q in quotas]
    for i in sorted(range(len(ids)),key=lambda i:(-(quotas[i]-counts[i]),i))[:len(free)-sum(counts)]:
        counts[i]+=1
    for i in range(len(ids)):
        if counts[i]: continue
        donors=[j for j in range(len(ids)) if counts[j]>1]
        if not donors: raise ValueError("Cannot allocate a roll to every system")
        j=max(donors,key=lambda j:(counts[j]-quotas[j],counts[j],-j))
        counts[j]-=1;counts[i]+=1
    by_roll={n:token for lo,hi,token in fixed for n in range(lo,hi+1)}
    cursor=0
    for token,count in zip(ids,counts):
        for n in free[cursor:cursor+count]: by_roll[n]=token
        cursor+=count
    rows=[]
    for n in range(1,21):
        token=by_roll[n]
        if rows and rows[-1][2]==token: rows[-1][1]=n
        else: rows.append([n,n,token])
    return check_rows(rows)

def generate(plan):
    if not isinstance(plan,dict): raise ValueError("Expected a hit-chart plan")
    labels=plan.get("labels",{})
    if not isinstance(labels,dict) or any(not isinstance(k,str) or not k or not isinstance(v,str) or not v
        or any(ord(c)<32 for c in v) for k,v in labels.items()):
        raise ValueError("Expected system ID to single-line label mapping")
    labels=dict(labels)
    systems=plan.get("systems",[])
    if not isinstance(systems,list): raise ValueError("Expected a system list")
    registry={}
    for system in systems:
        if not isinstance(system,dict): raise ValueError("Invalid system definition")
        token=system.get("id"); label=system.get("label"); sections=system.get("sections")
        if not isinstance(token,str) or not token or token in registry or not isinstance(label,str) or not label:
            raise ValueError("Invalid or duplicate system definition")
        if any(ord(c)<32 for c in label) or not isinstance(sections,list) or not sections:
            raise ValueError("Invalid system label or sections: "+token)
        expanded=[]
        for section in sections:
            if section=="side": expanded.extend(("port","starboard"))
            elif section in SECTIONS: expanded.append(section)
            else: raise ValueError("Unknown system section: "+str(section))
        if len(expanded)!=len(set(expanded)): raise ValueError("Duplicate system section: "+token)
        if token in labels and labels[token]!=label: raise ValueError("Conflicting label: "+token)
        labels[token]=label
        registry[token]={**system,"sections":expanded}
    specs=plan.get("charts",{})
    if not isinstance(specs,dict): raise ValueError("Expected chart specifications")
    if "side" in specs:
        if "port" in specs or "starboard" in specs: raise ValueError("Use side or separate port and starboard charts")
        specs={**specs,"port":specs["side"],"starboard":specs["side"]}
        del specs["side"]
    if set(specs)!=set(SECTIONS): raise ValueError("Specify forward, side (or port and starboard), aft and primary")
    charts={};basis={}
    for section in SECTIONS:
        spec=specs[section]
        if not isinstance(spec,dict): raise ValueError("Invalid chart specification: "+section)
        if set(spec)-{"rows","allocate","fromSystems","preset","fixed"}: raise ValueError("Unknown chart options: "+section)
        if "rows" in spec:
            if len(spec)!=1: raise ValueError("Exact rows cannot be combined with allocation")
            rows=check_rows(copy.deepcopy(spec["rows"]));basis[section]="source-ranges"
        else:
            preset=spec.get("preset")
            if preset not in (None,"section"): raise ValueError("Unknown hit-chart preset")
            if preset=="section" and section=="primary": raise ValueError("Section preset cannot be used for primary")
            fixed=spec.get("fixed",[[19,20,"primary"]] if preset=="section" else [])
            if not isinstance(fixed,list): raise ValueError("Expected fixed ranges")
            if spec.get("fromSystems") is True:
                if "allocate" in spec: raise ValueError("Choose fromSystems or allocate")
                items=[]
                for token,system in registry.items():
                    if section not in system["sections"]: continue
                    w=system.get("weight",1)
                    if isinstance(w,dict): w=w.get(section,1)
                    items.append({"id":token,"weight":w})
            else:
                if "fromSystems" in spec: raise ValueError("fromSystems must be true")
                items=spec.get("allocate")
            if preset=="section": labels.setdefault("primary","PRIMARY Hit")
            rows=allocate(items,fixed);basis[section]="weighted-proposal"
        for _,_,token in rows:
            if token not in labels: raise ValueError("Missing display label for system: "+token)
        charts[section]=rows
    result={"hitCharts":charts,"labels":labels,"basis":basis,"verified":False}
    if "source" in plan:
        if not isinstance(plan["source"],str) or not plan["source"].strip():
            raise ValueError("Expected a source reference")
        result["source"]=plan["source"]
    return result

def render(root,result,layout,text_width,fit_text=False):
    """Replace the printed chart block using the master source typography."""
    lookup={n.get("id"):n for n in root.iter() if n.get("id")}
    frame=layout["frameElements"]
    for key in frame:
        if key not in lookup: raise ValueError("Missing hit-chart frame")
    prototype=lookup[layout["rowPrototype"]]
    heading=lookup[layout["headingPrototype"]]
    for key in layout["hiddenElements"]:
        lookup[key].set("display","none")
    charts=result["hitCharts"]
    display=[("FORWARD HITS",charts["forward"],"forward")]
    if charts["port"]==charts["starboard"]:
        display.append(("SIDE HITS",charts["port"],"side"))
    else:
        display.extend([("PORT HITS",charts["port"],"port"),("STARBOARD HITS",charts["starboard"],"starboard")])
    display.extend([("AFT HITS",charts["aft"],"aft"),("PRIMARY HITS",charts["primary"],"primary")])
    pitch=layout["rowPitch"]; baseline=layout["firstHeadingBaseline"]
    row_base=layout["firstRowBaseline"]; heading_base=layout["headingPrototypeBaseline"]
    cursor=baseline
    group=ET.SubElement(root,S+"g",{"data-generated-hit-charts":"1"})
    def clone_text(source,txt,dy,attrs,max_width):
        node=copy.deepcopy(source)
        node.attrib.pop("id",None);node.attrib.pop("data-slot",None);node.attrib.pop("display",None)
        node.set("transform",f"translate(0 {dy:g}) "+node.get("transform",""))
        spans=list(node)
        if len(spans)!=1 or spans[0].tag!=S+"tspan": raise ValueError("Invalid chart text prototype")
        span=spans[0]
        span.set("x",span.get("x").split()[0])
        span.set("y",span.get("y").split()[0])
        span.text=txt
        node.attrib.update(attrs)
        size=float(node.get("font-size"))
        width=text_width(txt,node.get("font-family"),size)
        if width>max_width:
            if not fit_text or size*max_width/width<size*.65:
                raise ValueError("Hit-chart label exceeds the printed column: "+txt)
            node.set("font-size",str(round(size*max_width/width,4)))
        group.append(node)
    last_baseline=baseline
    for title,rows,section in display:
        clone_text(heading,title,cursor-heading_base,{"data-hit-heading":section},layout["textWidth"])
        for i,(lo,hi,token) in enumerate(rows):
            label=f"{lo}: " if lo==hi else f"{lo}-{hi}: "
            last_baseline=cursor+pitch*(i+1)
            clone_text(prototype,label+result["labels"][token],last_baseline-row_base,
                {"data-hit-chart":section,"data-hit-range":f"{lo} {hi}","data-hit-token":token},layout["textWidth"])
        cursor=last_baseline+layout["headingGap"]
    bottom=max(layout["originalBottom"],last_baseline+layout["bottomPadding"])
    if bottom>layout["maxBottom"]: raise ValueError("Generated hit charts exceed the available sheet space")
    extra=bottom-layout["originalBottom"]
    # The pinned source frame has an inverted Y axis. Extend its lower edge
    # without scaling its stroke or the text.
    for key in frame:
        n=lookup[key]
        d=n.get("d","")
        old=layout["frameBottomSourceY"]
        if not re.search(r"(?<![\d.])"+str(old)+r"(?![\d.])",d):
            raise ValueError("Unexpected source frame geometry")
        n.set("d",re.sub(r"(?<![\d.])"+str(old)+r"(?![\d.])",str(old-extra),d))
    metadata=ET.SubElement(root,S+"metadata",{"data-hit-chart-data":"1"})
    metadata.text=json.dumps(result,separators=(",",":"),ensure_ascii=False)
    group.set("data-hit-chart-bounds",f"17 147 87 {bottom-147:g}")
    return bottom
