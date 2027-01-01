"""Assemble editable tabletop SCS mount artwork, arc symbols and numbers."""
import json
import math
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
NUMBER_FONT="Omni Black"
NUMBER_FONT_SIZE=11.25
ARC_SIZE=20
ALLOWED={"number","arcId","facing","sourceFacing","arcRotation","arcFollowsFacing",
         "arcAnchor","arcSize","numberPosition","fontSize","clearance","numberElements","artwork"}

def number(v,name,lo=-360,hi=360):
    if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not lo<=v<=hi:
        raise ValueError("Invalid mount "+name)
    return float(v)

def pair(v,name):
    if not isinstance(v,list) or len(v)!=2: raise ValueError("Invalid mount "+name)
    return [number(n,name,-10000,10000) for n in v]

def rotate(x,y,cx,cy,angle):
    a=math.radians(angle);dx=x-cx;dy=y-cy
    return cx+dx*math.cos(a)-dy*math.sin(a),cy+dx*math.sin(a)+dy*math.cos(a)

def bounds(points):
    x=min(p[0] for p in points);y=min(p[1] for p in points)
    return x,y,max(p[0] for p in points)-x,max(p[1] for p in points)-y

def union(rects):
    return bounds([(x,y) for x,y,w,h in rects]+[(x+w,y+h) for x,y,w,h in rects])

def overlap(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return x<X+W and X<x+w and y<Y+H and Y<y+h

def fmt(n):
    if abs(n)<1e-8:n=0
    return format(n,".12g")

def resolve(placements,entries,config):
    """Allocate unique numbers in placement order, reserving explicit numbers first."""
    if config is None: config={}
    if config is True: config={"enabled":True}
    if config is False: config={}
    if not isinstance(config,dict) or set(config)-{"enabled","defaults","mounts"}:
        raise ValueError("Invalid weaponMountAssembly options")
    enabled=config.get("enabled",False)
    if type(enabled) is not bool: raise ValueError("Invalid weaponMountAssembly enabled")
    defaults=config.get("defaults",{}); mounts=config.get("mounts",{})
    if not isinstance(defaults,dict) or not isinstance(mounts,dict):
        raise ValueError("Invalid weapon mount defaults")
    for cid,spec in mounts.items():
        if cid not in entries or entries[cid].get("kind")!="ship-component" or entries[cid].get("systemKind")!="weapon":
            raise ValueError("Invalid weapon mount catalogue ID: "+str(cid))
        if not isinstance(spec,dict): raise ValueError("Invalid weapon mount configuration")
    selected={}; used=set()
    for i,p in enumerate(placements):
        e=entries.get(p.get("id"),{})
        explicit=p.get("mount")
        if explicit is False:continue
        if e.get("kind")!="ship-component" or e.get("systemKind")!="weapon":
            if explicit is not None: raise ValueError("Mount assembly requires a weapon component")
            continue
        if not enabled and explicit is None and e["id"] not in mounts:continue
        if explicit is not None and not isinstance(explicit,dict): raise ValueError("Invalid mount options")
        spec={**defaults,**mounts.get(e["id"],{}),**(explicit or {})}
        if set(spec)-ALLOWED: raise ValueError("Unknown mount options: "+str(set(spec)-ALLOWED))
        n=spec.get("number")
        if n is not None:
            if type(n) is not int or not 1<=n<=999 or n in used: raise ValueError("Invalid or duplicate mount number")
            used.add(n)
        selected[i]=spec
    next_number=1
    for spec in selected.values():
        if spec.get("number") is None:
            while next_number in used:next_number+=1
            if next_number>999:raise ValueError("Too many weapon mounts")
            spec["number"]=next_number;used.add(next_number)
    return selected

def layout(spec,box,entries,arc_metadata,text_width):
    if not isinstance(spec,dict) or set(spec)-ALLOWED: raise ValueError("Invalid mount specification")
    n=spec.get("number")
    if type(n) is not int or not 1<=n<=999: raise ValueError("Invalid mount number")
    arc=entries.get(spec.get("arcId"),{})
    if arc.get("kind")!="weapon-arc": raise ValueError("A catalogue arcId is required for each mount")
    bearings=arc_metadata(arc)
    if ("facing" in spec)!=("sourceFacing" in spec):
        raise ValueError("Mount facing and sourceFacing must be supplied together")
    facing=number(spec.get("facing",0),"facing",0,360)
    source=number(spec.get("sourceFacing",0),"sourceFacing",0,360)
    delta=(facing-source+180)%360-180
    follows=spec.get("arcFollowsFacing",False)
    if type(follows) is not bool: raise ValueError("Invalid arcFollowsFacing")
    arc_rotation=number(spec.get("arcRotation",0),"arcRotation")+(delta if follows else 0)
    size=number(spec.get("arcSize",ARC_SIZE),"arcSize",4,80)
    font=number(spec.get("fontSize",NUMBER_FONT_SIZE),"fontSize",3,20)
    clearance=number(spec.get("clearance",1.5),"clearance",0,15)
    ids=spec.get("numberElements",[])
    if not isinstance(ids,list) or any(not isinstance(i,str) or not i for i in ids):
        raise ValueError("Invalid mount numberElements")
    _,_,w,h=box;cx=w/2;cy=h/2
    turn=lambda x,y:rotate(x,y,cx,cy,delta)
    art=bounds([turn(x,y) for x,y in ((0,0),(w,0),(w,h),(0,h))])
    anchor=pair(spec.get("arcAnchor",[cx,cy]),"arcAnchor")
    if not 0<=anchor[0]<=w or not 0<=anchor[1]<=h: raise ValueError("Arc anchor outside component")
    ax,ay=turn(*anchor)
    arc_box=(ax-size/2,ay-size/2,size,size)
    body=union([art,arc_box])
    label=str(n);tw=text_width(label,NUMBER_FONT,font)
    if "numberPosition" in spec:
        nx,ny=pair(spec["numberPosition"],"numberPosition")
        # Position is the label baseline relative to the unrotated component's top-left.
    else:
        nx=body[0]+body[2]+clearance+1
        ny=body[1]+body[3]/2+font*.35
    label_box=(nx,ny-font,tw,font*1.25)
    # Keep the number clear of both the mount and the arc symbol.
    def expand(r,p):return (r[0]-p,r[1]-p,r[2]+2*p,r[3]+2*p)
    if any(overlap(label_box,expand(r,clearance)) for r in (art,arc_box)):
        raise ValueError("Mount number overlaps component or arc clearance")
    total=expand(union([art,arc_box,label_box]),clearance)
    return {"bounds":total,"rotation":delta,"center":[cx,cy],"anchor":[ax,ay],
            "arcRotation":arc_rotation,"arcSize":size,"numberPosition":[nx,ny],
            "fontSize":font,"bearings":bearings,"arcId":arc["id"],"number":n}

def render(spec,base,box,arc,info,prefix_source):
    """Base and arc are catalogue SVG fragments. Keep the seven-hex grid upright."""
    vx,vy,_,_=box
    x,y,w,h=info["bounds"];cx,cy=info["center"];ax,ay=info["anchor"]
    root=ET.Element(S+"svg")
    group=ET.SubElement(root,S+"g",{"data-generated-mount-assembly":"1",
        "transform":f"translate({fmt(-x)} {fmt(-y)})"})
    art=ET.SubElement(group,S+"g",{"data-mount-art":"1",
        "transform":f"rotate({fmt(info['rotation'])} {fmt(cx)} {fmt(cy)}) translate({fmt(-vx)} {fmt(-vy)})"})
    for parent in base.iter():
        for child in list(parent):
            if child.tag==S+"text":
                content="".join(child.itertext()).strip()
                if child.get("id") in spec.get("numberElements",[]) or content.rstrip(".").isdigit():
                    parent.remove(child)
    art.extend(list(base))
    prefix_source(arc,"arc-")
    sector=next((n for n in arc if n.get("data-arc-layer")=="sector"),None)
    if sector is None:raise ValueError("Arc artwork has no sector layer")
    if info["arcRotation"]:
        sector.set("transform",f"rotate({fmt(info['arcRotation'])}) "+sector.get("transform",""))
    size=info["arcSize"]
    ag=ET.SubElement(group,S+"g",{"data-mount-arc":info["arcId"],
        "transform":f"translate({fmt(ax)} {fmt(ay)}) scale({fmt(size/ARC_SIZE)})",
        "data-arc-start":fmt((info["bearings"]["start"]+info["arcRotation"])%360),
        "data-arc-end":fmt((info["bearings"]["end"]+info["arcRotation"])%360),
        "data-arc-coverage-degrees":str(info["bearings"]["coverageDegrees"]),
        "data-arc-bearing-reference":"bow-clockwise",
        "data-arc-verified":"false"})
    ag.extend(list(arc))
    nx,ny=info["numberPosition"]
    label=ET.SubElement(group,S+"text",{"data-mount-number":str(info["number"]),
        "x":fmt(nx),"y":fmt(ny),"font-family":NUMBER_FONT,"font-size":fmt(info["fontSize"]),"fill":"#231f20"})
    label.text=str(info["number"])
    return root

def metadata(spec):
    return json.dumps(spec,sort_keys=True,separators=(",",":"),ensure_ascii=False)
