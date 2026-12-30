"""Lay out editable SCS damage cells and their enclosing component outlines."""
import json
import math
import xml.etree.ElementTree as ET

S="{http://www.w3.org/2000/svg}"
DEFAULTS={"cellSize":6.75,"cellGap":0,"padding":2.25,"strokeWidth":0.75,"outline":"stepped"}

def number(value,name,minimum,maximum):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or not minimum<=value<=maximum:
        raise ValueError("Invalid component geometry "+name)
    return float(value)

def integer(value,name,minimum,maximum):
    if type(value) is not int or not minimum<=value<=maximum:
        raise ValueError("Invalid component geometry "+name)
    return value

def fmt(n):
    return format(round(n,6),".6f").rstrip("0").rstrip(".") or "0"

def layout(spec):
    """Resolve capacity and row counts into a bounded, centred grid."""
    allowed=set(DEFAULTS)|{"capacity","columns","rows","cellIds"}
    if not isinstance(spec,dict) or set(spec)-allowed: raise ValueError("Invalid component geometry options")
    capacity=integer(spec.get("capacity"),"capacity",1,400)
    if "rows" in spec and "columns" in spec: raise ValueError("Choose rows or columns")
    if "rows" in spec:
        rows=spec["rows"]
        if not isinstance(rows,list) or not rows: raise ValueError("Invalid component geometry rows")
        rows=[integer(n,"row count",1,400) for n in rows]
        if sum(rows)!=capacity: raise ValueError("Component geometry rows must sum to capacity")
    else:
        columns=integer(spec.get("columns",min(4,capacity)),"columns",1,400)
        rows=[min(columns,capacity-i) for i in range(0,capacity,columns)]
    size=number(spec.get("cellSize",DEFAULTS["cellSize"]),"cellSize",1,50)
    gap=number(spec.get("cellGap",DEFAULTS["cellGap"]),"cellGap",0,20)
    pad=number(spec.get("padding",DEFAULTS["padding"]),"padding",0.5,30)
    stroke=number(spec.get("strokeWidth",DEFAULTS["strokeWidth"]),"strokeWidth",0.1,4)
    if pad<stroke: raise ValueError("Component padding must be at least the outline stroke width")
    outline=spec.get("outline",DEFAULTS["outline"])
    if outline not in ("stepped","rectangular"): raise ValueError("Invalid component geometry outline")
    if outline=="stepped" and 2*pad>size+gap:
        raise ValueError("Stepped outline padding exceeds row spacing; use rectangular outline")
    ids=spec.get("cellIds",[str(i+1) for i in range(capacity)])
    if not isinstance(ids,list) or len(ids)!=capacity or any(not isinstance(i,str) or not i or
            any(ord(c)<32 for c in i) for i in ids) or len(set(ids))!=capacity:
        raise ValueError("Invalid component geometry cellIds")
    # Half the outline stroke remains inside the reported bounding box.
    margin=stroke/2
    widest=max(rows)*size+(max(rows)-1)*gap
    width=widest+2*(pad+margin)
    height=len(rows)*size+(len(rows)-1)*gap+2*(pad+margin)
    if width>612 or height>792: raise ValueError("Component geometry exceeds sheet dimensions")
    cells=[]; edges=set(); extents=[]
    for r,count in enumerate(rows):
        row_width=count*size+(count-1)*gap
        left=(width-row_width)/2
        y=pad+margin+r*(size+gap)
        extents.append((left,left+row_width))
        for col in range(count):
            x=left+col*(size+gap)
            cells.append((ids[len(cells)],x,y,size))
            corners=[(x,y),(x+size,y),(x+size,y+size),(x,y+size)]
            for a,b in zip(corners,corners[1:]+corners[:1]):
                edges.add(tuple(sorted((tuple(round(v,6) for v in a),tuple(round(v,6) for v in b)))))
    if outline=="rectangular":
        points=[(margin,margin),(width-margin,margin),(width-margin,height-margin),(margin,height-margin)]
    else:
        # Extend the wider row's outline into the adjacent narrow row so
        # every cell retains padding even at a change in row width.
        def transition(i,side):
            current=extents[i][side]; following=extents[i+1][side]
            boundary=pad+margin+(i+1)*size+i*gap+gap/2
            if current==following:return boundary
            next_wider=rows[i+1]>rows[i]
            return boundary-pad if next_wider else boundary+pad
        right=[(extents[0][1]+pad,margin)]
        left=[(extents[0][0]-pad,margin)]
        for i in range(len(rows)-1):
            for side,points_side in ((1,right),(0,left)):
                y=transition(i,side)
                offset=pad if side else -pad
                points_side.extend([(extents[i][side]+offset,y),(extents[i+1][side]+offset,y)])
        right.append((extents[-1][1]+pad,height-margin))
        left.append((extents[-1][0]-pad,height-margin))
        points=right+list(reversed(left))
    return {"width":width,"height":height,"cells":cells,"edges":sorted(edges),
            "outline":points,"stroke":stroke}

def render(spec):
    result=layout(spec)
    g=ET.Element(S+"g",{"data-generated-component-geometry":"1"})
    points=result["outline"]
    d="M"+" L".join(fmt(x)+" "+fmt(y) for x,y in points)+" Z"
    ET.SubElement(g,S+"path",{"data-component-outline":"1","d":d,"fill":"none",
        "stroke":"#231f20","stroke-width":fmt(result["stroke"]),"stroke-linejoin":"miter"})
    # A single path draws shared edges once, keeping adjacent cells equally weighted.
    lines=" ".join("M"+fmt(a[0])+" "+fmt(a[1])+" L"+fmt(b[0])+" "+fmt(b[1])
                   for a,b in result["edges"])
    ET.SubElement(g,S+"path",{"data-damage-grid":"1","d":lines,"fill":"none",
        "stroke":"#231f20","stroke-width":fmt(result["stroke"])})
    # The individual cell rectangles are available to downstream importers.
    cells=ET.SubElement(g,S+"g",{"data-damage-cells":"1","fill":"none","stroke":"none"})
    for ident,x,y,size in result["cells"]:
        ET.SubElement(cells,S+"rect",{"data-damage-cell":ident,"x":fmt(x),"y":fmt(y),
            "width":fmt(size),"height":fmt(size)})
    return g

def metadata(spec):
    layout(spec)
    return json.dumps(spec,sort_keys=True,separators=(",",":"),ensure_ascii=False)

def dimensions(spec):
    result=layout(spec)
    return [0,0,result["width"],result["height"]]
