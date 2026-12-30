"""Place editable SCS armour markers around hull facings and components."""
import json
import math
import pathlib
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
ROOT=pathlib.Path(__file__).resolve().parents[2]
FACINGS=("forward","port","starboard","aft","primary")
SIDES={"forward":"above","aft":"below","port":"left","starboard":"right","primary":"right"}

def number(v,name,lo,hi):
    if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not lo<=v<=hi:
        raise ValueError("Invalid armour "+name)
    return float(v)

def rect(v,name):
    if not isinstance(v,(list,tuple)) or len(v)!=4: raise ValueError("Invalid armour "+name)
    x,y,w,h=(number(n,name,-10000,10000) for n in v)
    if w<=0 or h<=0: raise ValueError("Invalid armour "+name)
    return x,y,w,h

def point(v):
    if not isinstance(v,list) or len(v)!=2: raise ValueError("Invalid armour position")
    return tuple(number(n,"position",-10000,10000) for n in v)

def contains(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return X>=x-1e-7 and Y>=y-1e-7 and X+W<=x+w+1e-7 and Y+H<=y+h+1e-7

def overlaps(a,b):
    x,y,w,h=a;X,Y,W,H=b
    return x<X+W-1e-7 and X<x+w-1e-7 and y<Y+H-1e-7 and Y<y+h-1e-7

def fmt(n):
    if abs(n)<1e-8:n=0
    return format(n,".12g")

def candidates(box,side,r,clearance):
    x,y,w,h=box;cx=x+w/2;cy=y+h/2
    d=r+clearance+0.01
    step=2*r+clearance
    if side=="inside":
        yield cx,cy
        for ring in range(1,13):
            for dx,dy in ((0,-1),(1,0),(0,1),(-1,0),(1,-1),(1,1),(-1,1),(-1,-1)):
                yield cx+dx*ring*step,cy+dy*ring*step
        return
    for i in range(25):
        offset=0 if i==0 else ((i+1)//2)*step*(1 if i%2 else -1)
        if side=="above":yield cx+offset,y-d
        elif side=="below":yield cx+offset,y+h+d
        elif side=="left":yield x-d,cy+offset
        elif side=="right":yield x+w+d,cy+offset
        else:raise ValueError("Invalid armour side")

def generate(plan,page,blocked,targets,text_width,areas):
    """Targets are placement-index to component bounds. All coordinates are sheet units."""
    if not isinstance(plan,dict) or set(plan)-{"hullBounds","facings","positions","components",
            "requiredFacings","radius","strokeWidth","clearance","shape"}:
        raise ValueError("Invalid armour plan options")
    style=json.loads((ROOT/"assets/scs-catalogue/armour-markers.json").read_text())
    if style["version"]!=1: raise ValueError("Unsupported armour marker style")
    radius=number(plan.get("radius",style["radius"]),"radius",4,15)
    stroke=number(plan.get("strokeWidth",style["strokeWidth"]),"strokeWidth",0.25,3)
    clearance=number(plan.get("clearance",2),"clearance",0,15)
    shape=plan.get("shape","circle")
    if shape not in ("circle","diamond"):raise ValueError("Invalid armour marker shape")
    facings=plan.get("facings",{});positions=plan.get("positions",{})
    components=plan.get("components",[])
    if not isinstance(facings,dict) or set(facings)-set(FACINGS):raise ValueError("Invalid armour facings")
    if not isinstance(positions,dict) or set(positions)-set(facings):raise ValueError("Invalid armour facing positions")
    if not isinstance(components,list):raise ValueError("Invalid component armour list")
    required=plan.get("requiredFacings",list(FACINGS[:4]) if facings else [])
    if not isinstance(required,list) or any(f not in FACINGS for f in required) or len(set(required))!=len(required):
        raise ValueError("Invalid required armour facings")
    if set(required)-set(facings):raise ValueError("Missing armour facings: "+", ".join(sorted(set(required)-set(facings))))
    hull=rect(plan["hullBounds"],"hullBounds") if "hullBounds" in plan else None
    if hull and not contains(page,hull):raise ValueError("Armour hull bounds outside sheet")
    if any(f not in positions for f in facings) and not hull:
        raise ValueError("Automatic facing placement requires hullBounds")
    requests=[]
    for facing in FACINGS:
        if facing in facings:
            requests.append({"id":"hull-"+facing,"facing":facing,"value":facings[facing],
                             "position":positions.get(facing),"box":hull,
                             "side":"inside" if facing=="primary" else SIDES[facing],"shape":shape})
    seen=set()
    for item in components:
        if not isinstance(item,dict) or set(item)-{"placement","facing","value","position","side","shape"}:
            raise ValueError("Invalid component armour options")
        index=item.get("placement")
        if type(index) is not int or index not in targets or index in seen:
            raise ValueError("Invalid or duplicate armour component placement")
        seen.add(index)
        if not targets[index][1]:
            raise ValueError("Component armour requires clean artwork or armourClean review: "+str(index))
        facing=item.get("facing")
        if facing not in FACINGS:raise ValueError("Invalid component armour facing")
        side=item.get("side",SIDES[facing])
        if side not in ("above","below","left","right"):raise ValueError("Invalid component armour side")
        marker_shape=item.get("shape",shape)
        if marker_shape not in ("circle","diamond"):raise ValueError("Invalid armour marker shape")
        requests.append({"id":"component-"+str(index),"facing":facing,"value":item.get("value"),
                         "position":item.get("position"),"box":targets[index][0],"side":side,"shape":marker_shape})
    if not requests:raise ValueError("Armour plan has no markers")
    occupied=list(blocked); result=[]
    outer=radius+stroke/2
    for request in requests:
        v=request["value"]
        if type(v) is not int or not 0<=v<=99:raise ValueError("Armour value must be an integer from 0 to 99")
        if request["position"] is not None:
            choices=[point(request["position"])]
        else:
            choices=candidates(request["box"],request["side"],outer,clearance)
        selected=None
        for cx,cy in choices:
            box=(cx-outer,cy-outer,2*outer,2*outer)
            space=(box[0]-clearance,box[1]-clearance,box[2]+2*clearance,box[3]+2*clearance)
            if (not contains(page,space) or not any(contains(a,space) for a in areas)
                    or any(overlaps(space,b) for b in occupied)):continue
            if request["side"]=="inside" and request["box"] and not contains(request["box"],box):continue
            if request["id"].startswith("hull-") and hull:
                hx,hy,hw,hh=hull;f=request["facing"]
                if f in ("forward","aft") and not hx<=cx<=hx+hw:continue
                if f in ("port","starboard") and not hy<=cy<=hy+hh:continue
                if ((f=="forward" and cy>hy+hh/2) or (f=="aft" and cy<hy+hh/2) or
                    (f=="port" and cx>hx+hw/2) or (f=="starboard" and cx<hx+hw/2)):continue
            selected=(cx,cy,box);break
        if selected is None:raise ValueError("No clear armour position for "+request["id"])
        cx,cy,box=selected
        # Keep the value inside the marker, including two-digit values.
        font=style["fontSize"]
        available=(radius*1.35 if request["shape"]=="circle" else radius*1.1)
        width=text_width(str(v),style["fontFamily"],font)
        if width>available:font*=available/width
        if font<style["minimumFontSize"]:raise ValueError("Armour value does not fit marker")
        result.append({"id":request["id"],"facing":request["facing"],"value":v,
                       "center":[cx,cy],"shape":request["shape"],"fontSize":font,"box":box})
        occupied.append(box)
    return result,{"radius":radius,"strokeWidth":stroke,"fontFamily":style["fontFamily"],
                   "baselineRatio":style["baselineRatio"],"colour":style["colour"]}

def render(root,plan,page,blocked,targets,text_width,reserved,areas):
    markers,style=generate(plan,page,blocked,targets,text_width,areas)
    group=ET.SubElement(root,S+"g",{"data-generated-armour":"1"})
    meta=ET.SubElement(group,S+"metadata",{"data-armour-plan":"1"})
    meta.text=json.dumps({"plan":plan,"reserved":reserved},sort_keys=True,separators=(",",":"),ensure_ascii=False)
    r=style["radius"];stroke=style["strokeWidth"]
    for m in markers:
        cx,cy=m["center"];colour=style["colour"]
        target=("hull:"+m["facing"] if m["id"].startswith("hull-") else
                "placement:"+m["id"].removeprefix("component-"))
        node=ET.SubElement(group,S+"g",{"data-armour-id":m["id"],"data-armour-facing":m["facing"],
                                       "data-armour-target":target,"data-armour-value":str(m["value"])})
        attrs={"fill":"#ffffff","stroke":colour,"stroke-width":fmt(stroke)}
        if m["shape"]=="circle":
            ET.SubElement(node,S+"circle",{**attrs,"cx":fmt(cx),"cy":fmt(cy),"r":fmt(r)})
        else:
            ET.SubElement(node,S+"path",{**attrs,"d":f"M{fmt(cx)} {fmt(cy-r)} L{fmt(cx+r)} {fmt(cy)} L{fmt(cx)} {fmt(cy+r)} L{fmt(cx-r)} {fmt(cy)} Z"})
        font=m["fontSize"]
        label=ET.SubElement(node,S+"text",{"x":fmt(cx),"y":fmt(cy+font*style["baselineRatio"]),
            "font-family":style["fontFamily"],"font-size":fmt(font),"fill":colour,"text-anchor":"middle"})
        label.text=str(m["value"])
    return group
