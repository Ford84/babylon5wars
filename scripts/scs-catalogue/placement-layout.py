"""Suggest sheet positions from a hull section and a catalogue arc."""
import json
import math
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
SECTIONS=("forward","port","starboard","aft","primary")

def num(v,name,lo=-10000,hi=10000):
    if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not lo<=v<=hi:
        raise ValueError("Invalid placement "+name)
    return float(v)

def rect(v,name):
    if not isinstance(v,(list,tuple)) or len(v)!=4:raise ValueError("Invalid placement "+name)
    x,y,w,h=[num(n,name) for n in v]
    if w<=0 or h<=0:raise ValueError("Invalid placement "+name)
    return x,y,w,h

def pair(v,name):
    if not isinstance(v,(list,tuple)) or len(v)!=2:raise ValueError("Invalid placement "+name)
    return tuple(num(n,name) for n in v)

def contains(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return X>=x-1e-7 and Y>=y-1e-7 and X+W<=x+w+1e-7 and Y+H<=y+h+1e-7

def overlaps(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return x<X+W-1e-7 and X<x+w-1e-7 and y<Y+H-1e-7 and Y<y+h-1e-7

def expand(r,g):
    x,y,w,h=r
    return x-g,y-g,w+2*g,h+2*g

def fmt(n):
    if abs(n)<1e-8:n=0
    return format(n,".12g")

def config(spec,region_bounds):
    if not isinstance(spec,dict) or set(spec)-{"enabled","hullBounds","origin","sections","region",
            "gap","grid","containFootprint","showGuides","assignments"}:
        raise ValueError("Invalid placementLayout options")
    enabled=spec.get("enabled",True);show=spec.get("showGuides",False)
    contain=spec.get("containFootprint",True)
    if any(type(v) is not bool for v in (enabled,show,contain)):raise ValueError("Invalid placementLayout flags")
    region=spec.get("region","shipDiagram")
    if region not in ("shipDiagram","upperDiagram") or region not in region_bounds:
        raise ValueError("Invalid placement region")
    hull=rect(spec.get("hullBounds"),"hullBounds")
    if not contains(region_bounds[region],hull):raise ValueError("Placement hull bounds outside diagram region")
    x,y,w,h=hull
    origin=pair(spec.get("origin",[x+w/2,y+h/2]),"origin")
    if not contains(hull,(*origin,0,0)):raise ValueError("Placement origin outside hull bounds")
    defaults={"forward":(x,y,w,h*.34),"aft":(x,y+h*.66,w,h*.34),
              "port":(x,y+h*.34,w*.35,h*.32),
              "starboard":(x+w*.65,y+h*.34,w*.35,h*.32),
              "primary":(x+w*.35,y+h*.34,w*.30,h*.32)}
    overrides=spec.get("sections",{})
    if not isinstance(overrides,dict) or set(overrides)-set(SECTIONS):raise ValueError("Invalid placement sections")
    for k,v in overrides.items():
        defaults[k]=rect(v,k)
        if not contains(hull,defaults[k]):raise ValueError("Placement section outside hull: "+k)
    assignments=spec.get("assignments",{})
    if not isinstance(assignments,dict) or any(not isinstance(v,dict) or set(v)-{"section","arcId"}
            for v in assignments.values()):raise ValueError("Invalid placement assignments")
    return {"enabled":enabled,"showGuides":show,"containFootprint":contain,"region":region,
            "regionBounds":list(region_bounds[region]),"hullBounds":list(hull),"origin":list(origin),
            "sections":{k:list(v) for k,v in defaults.items()},
            "gap":num(spec.get("gap",4),"gap",0,30),"grid":num(spec.get("grid",4),"grid",1,30),
            "assignments":assignments}

def direction(angle):
    a=math.radians(angle)
    return math.sin(a),-math.cos(a)

def cross(a,b):return a[0]*b[1]-a[1]*b[0]

def clip(poly,fn):
    if not poly:return []
    result=[];prev=poly[-1];pv=fn(prev)
    for cur in poly:
        cv=fn(cur)
        if (pv>=-1e-8)!=(cv>=-1e-8):
            t=pv/(pv-cv)
            result.append((prev[0]+t*(cur[0]-prev[0]),prev[1]+t*(cur[1]-prev[1])))
        if cv>=-1e-8:result.append(cur)
        prev,pv=cur,cv
    return result

def polygon_area(poly):
    return abs(sum(cross(a,b) for a,b in zip(poly,poly[1:]+poly[:1])))/2 if poly else 0

def guide(cfg,section,arc,rotation):
    if section not in SECTIONS:raise ValueError("Unknown ship section: "+str(section))
    x,y,w,h=cfg["sections"][section]
    rectpoly=[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
    ox,oy=cfg["origin"]
    start=(arc["start"]+rotation)%360;coverage=arc["coverageDegrees"]
    if coverage==360:polys=[rectpoly]
    else:
        polys=[];steps=math.ceil(coverage/90);part=coverage/steps
        for i in range(steps):
            a=direction(start+i*part);b=direction(start+(i+1)*part)
            rel=lambda p:(p[0]-ox,p[1]-oy)
            poly=clip(rectpoly,lambda p:cross(a,rel(p)))
            poly=clip(poly,lambda p:-cross(b,rel(p)))
            if polygon_area(poly)>1e-6:polys.append(poly)
    if not polys:raise ValueError("Section and arc have no common placement area: "+section)
    return {"section":section,"start":start,"coverage":coverage,"polygons":polys}

def inside(poly,p):
    # Clipped polygons retain clockwise screen-coordinate ordering.
    return all(cross((b[0]-a[0],b[1]-a[1]),(p[0]-a[0],p[1]-a[1]))>=-1e-6
               for a,b in zip(poly,poly[1:]+poly[:1]))

def permitted(g,p):return any(inside(poly,p) for poly in g["polygons"])

def choose(cfg,g,size,offset,blocked):
    w,h=pair(size,"size");dx,dy=pair(offset,"anchorOffset")
    if w<=0 or h<=0 or not 0<=dx<=w or not 0<=dy<=h:raise ValueError("Invalid placement footprint")
    polys=g["polygons"];ox,oy=cfg["origin"]
    points=[p for poly in polys for p in poly]
    xmin=min(p[0] for p in points);xmax=max(p[0] for p in points)
    ymin=min(p[1] for p in points);ymax=max(p[1] for p in points)
    # Prefer the outside of the section along the arc bisector.
    ux,uy=direction(g["start"]+g["coverage"]/2)
    hx,hy,hw,hh=cfg["hullBounds"]
    distances=[(edge-origin)/velocity for edge,origin,velocity in
               ((hx,ox,ux),(hx+hw,ox,ux),(hy,oy,uy),(hy+hh,oy,uy)) if abs(velocity)>1e-9]
    distance=min((d for d in distances if d>1e-7),default=0)*.82
    preferred=(ox+ux*distance,oy+uy*distance)
    candidates=[preferred]
    for poly in polys:
        candidates.append((sum(p[0] for p in poly)/len(poly),sum(p[1] for p in poly)/len(poly)))
        candidates.extend(poly)
    step=cfg["grid"]
    for iy in range(math.ceil(ymin/step),math.floor(ymax/step)+1):
        for ix in range(math.ceil(xmin/step),math.floor(xmax/step)+1):
            candidates.append((ix*step,iy*step))
    candidates.sort(key=lambda p:((p[0]-preferred[0])**2+(p[1]-preferred[1])**2,p[1],p[0]))
    domain=cfg["hullBounds"] if cfg["containFootprint"] else cfg["regionBounds"]
    for p in candidates:
        if not permitted(g,p):continue
        box=(p[0]-dx,p[1]-dy,w,h)
        if not contains(domain,box):continue
        space=expand(box,cfg["gap"])
        if any(overlaps(space,b) for b in blocked):continue
        return box
    raise ValueError("No clear placement for section "+g["section"]+" and selected arc; adjust sections, hull bounds or use manual placement")

def draw(root,cfg,records,entries,arc_metadata,reserved):
    group=ET.SubElement(root,S+"g",{"data-placement-guides":"1",
        **({} if cfg["showGuides"] else {"display":"none"})})
    meta=ET.SubElement(group,S+"metadata",{"data-placement-layout-data":"1"})
    meta.text=json.dumps({"config":cfg,"placements":records,"reserved":reserved},sort_keys=True,separators=(",",":"))
    for record in records:
        arc=arc_metadata(entries[record["arcId"]])
        g=guide(cfg,record["section"],arc,record["rotation"])
        node=ET.SubElement(group,S+"g",{"data-placement-index":str(record["index"]),
            "data-placement-section":record["section"],"data-placement-arc":record["arcId"]})
        for poly in g["polygons"]:
            ET.SubElement(node,S+"polygon",{"points":" ".join(fmt(x)+","+fmt(y) for x,y in poly),
                "fill":"#409bd4","fill-opacity":"0.12","stroke":"#2873a8","stroke-width":"0.5"})
    return group
