"""Extract seven-hex firing-arc symbols from the checked-in live SVG sheets.

Requires FontTools and Inkscape. The output contains artwork references, not
approved mount arcs. See scripts/scs-arcs.py for the source review method.
"""
import importlib.util
import json
import math
import pathlib
import re
from collections import defaultdict
from fontTools.misc.transform import Identity, Transform
from fontTools.pens.recordingPen import RecordingPen
from fontTools.svgLib.path import parse_path

ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=ROOT/"assets/scs-catalogue"
S="{http://www.w3.org/2000/svg}"
spec=importlib.util.spec_from_file_location("index_builder",pathlib.Path(__file__).with_name("build-index.py"))
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)

def transform(value):
    result=Identity
    for name,args in re.findall(r"([a-zA-Z]+)\s*\(([^)]*)\)",value or ""):
        v=list(map(float,re.findall(r"[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?",args)))
        if name=="matrix" and len(v)==6:t=Transform(*v)
        elif name=="translate" and len(v) in (1,2):t=Identity.translate(v[0],v[1] if len(v)>1 else 0)
        elif name=="scale" and len(v) in (1,2):t=Identity.scale(v[0],v[1] if len(v)>1 else v[0])
        elif name=="rotate" and len(v) in (1,3):
            t=Identity
            if len(v)==3:t=t.translate(v[1],v[2])
            t=t.rotate(math.radians(v[0]))
            if len(v)==3:t=t.translate(-v[1],-v[2])
        elif name=="skewX" and len(v)==1:t=Identity.skew(math.radians(v[0]),0)
        elif name=="skewY" and len(v)==1:t=Identity.skew(0,math.radians(v[0]))
        else:raise ValueError("Unsupported transform "+name)
        result=result.transform(t)
    return result

def walk(root):
    nodes={};transforms={}
    def visit(n,t):
        t=t.transform(transform(n.get("transform")))
        if n.get("id"):nodes[n.get("id")]=n;transforms[n.get("id")]=t
        for child in n:visit(child,t)
    visit(root,Identity)
    return nodes,transforms

def operations(d,t):
    pen=RecordingPen()
    parse_path(d,pen)
    return [(op,tuple(t.transformPoint(p) for p in pts)) for op,pts in pen.value]

def bearing(c,p):
    return math.degrees(math.atan2(p[0]-c[0],c[1]-p[1]))%360

def lane(a):
    q=round(a/30)*30
    return q%360 if abs(a-q)<=9 else None

def sector(ops):
    # The printed sector starts at its hub, follows a radial line, traces
    # one or more Beziers, and returns to the hub.
    if len(ops)<5 or ops[0][0]!="moveTo" or ops[1][0]!="lineTo" or ops[-1][0]!="closePath":return
    if ops[-2][0]!="lineTo" or any(op!="curveTo" for op,_ in ops[2:-2]):return
    c=ops[0][1][0];first=ops[1][1][0]
    if math.dist(c,ops[-2][1][0])>.5:return
    last=ops[-3][1][-1]
    radius=math.dist(c,first)
    if not 2.5<=radius<=25 or abs(math.dist(c,last)-radius)>radius*.15:return
    a,b=lane(bearing(c,first)),lane(bearing(c,last))
    if a is None or b is None or a==b:return
    previous=first;mids=[]
    for _,pts in ops[2:-2]:
        if len(pts)!=3:return
        p0,p1,p2,p3=previous,*pts
        midpoint=tuple((p0[i]+3*p1[i]+3*p2[i]+p3[i])/8 for i in (0,1))
        mids.append(bearing(c,midpoint));previous=p3
    span=(b-a)%360
    if any((m-a)%360>span+9 for m in mids):a,b=b,a;span=(b-a)%360
    if any((m-a)%360>span+9 for m in mids):return
    return c,a,b,span

def circle(ops):
    if len(ops)<5 or ops[0][0]!="moveTo" or ops[-1][0]!="closePath":return
    if any(op!="curveTo" for op,_ in ops[1:-1]):return
    points=[ops[0][1][0]]+[p[-1] for _,p in ops[1:-1]]
    if math.dist(points[0],points[-1])>.5:return
    xs=[p[0] for p in points];ys=[p[1] for p in points]
    c=((min(xs)+max(xs))/2,(min(ys)+max(ys))/2)
    radii=[math.dist(c,p) for p in points]
    if not 2.5<=max(radii)<=25 or max(radii)-min(radii)>max(radii)*.12:return
    return c,0,0,360

def grey(fill):
    if not fill or not re.fullmatch(r"#[0-9a-fA-F]{6}",fill):return False
    rgb=[int(fill[i:i+2],16)/255 for i in (1,3,5)]
    return .25<max(rgb)<.8 and max(rgb)-min(rgb)<.13

def add_rotations(entries):
    """Reuse source symbols at other 30-degree bearings without redrawing."""
    originals=list(entries)
    present={e["id"] for e in originals}
    spans=sorted({e["coverageDegrees"] for e in originals})
    for span in spans:
        if span==360:continue
        candidates=[e for e in originals if e["coverageDegrees"]==span]
        for start in range(0,360,30):
            end=(start+span)%360
            key=f"arc-{start:03d}-{end:03d}"
            if key in present:continue
            def delta(e):return (start-e["start"]+180)%360-180
            src=min(candidates,key=lambda e:(abs(delta(e)),e["id"]))
            angle=delta(src)
            cx,cy=src["center"]
            x,y,w,h=src["viewBox"]
            r=math.radians(angle);c=math.cos(r);s=math.sin(r)
            corners=[(cx+c*(X-cx)-s*(Y-cy),cy+s*(X-cx)+c*(Y-cy))
                     for X in (x,x+w) for Y in (y,y+h)]
            left=min(p[0] for p in corners);top=min(p[1] for p in corners)
            right=max(p[0] for p in corners);bottom=max(p[1] for p in corners)
            left=min(left,x);top=min(top,y);right=max(right,x+w);bottom=max(bottom,y+h)
            entries.append({"id":key,"kind":"weapon-arc",
                "label":f"{start}°–{end}° · {span}°","start":start,"end":end,
                "coverageDegrees":span,"source":src["source"],"elements":src["elements"],
                "center":src["center"],"sectorElements":src["sectorElements"],
                "gridElements":src["gridElements"],"viewBox":[round(v,4) for v in
                (left,top,right-left,bottom-top)],"status":"source-rotated",
                "sourceId":src["id"],"rotationDegrees":angle,"occurrences":0})
    return sorted(entries,key=lambda e:e["id"])

def main():
    found=defaultdict(list)
    sources={}
    for path in sorted((ROOT/"public/images").glob("*-live.svg")):
        root=builder.identified(path)
        nodes,matrices=walk(root)
        bounds=builder.scan(path)
        shapes=[n for n in bounds if n[1]=="path" and 2<n[2][2]<45 and 2<n[2][3]<45]
        hexes=[]
        for n in shapes:
            x,y,w,h=n[2];e=nodes[n[0]];d=e.get("d","")
            if not (2<=w<=8 and 2<=h<=8 and e.get("fill") in ("none",None) and e.get("stroke")):continue
            if re.search("[CcQqSsTtAa]",d):continue
            try:ops=operations(d,matrices[n[0]])
            except (ValueError,AssertionError):continue
            points=[pts[0] for op,pts in ops if op in ("moveTo","lineTo")]
            unique={(round(a,2),round(b,2)) for a,b in points}
            if len(unique) in (6,7) and ops[-1][0] in ("closePath","endPath"):
                hexes.append((n,(x+w/2,y+h/2),w))
        for n in shapes:
            e=nodes[n[0]];d=e.get("d","")
            if not grey(e.get("fill")) or not re.search("[Cc]",d):continue
            try:
                ops=operations(d,matrices[n[0]])
                result=sector(ops) or circle(ops)
            except (ValueError,AssertionError):continue
            if not result:continue
            c,a,b,span=result
            hubs=[(h,p,w) for h,p,w in hexes if math.dist(p,c)<.8]
            if len(hubs)!=1:continue
            hub,_,w=hubs[0]
            neighbours=[(h,p) for h,p,v in hexes if abs(v-w)<.3 and .65*w<=math.dist(p,c)<=1.25*w]
            if len(neighbours)!=6:continue
            # Preserve the original shading, outline and seven source hexes.
            copies=[n[0]]
            for q in shapes:
                other=nodes[q[0]]
                if q[0]!=n[0] and other.get("d")==d and matrices[q[0]]==matrices[n[0]]:
                    copies.append(q[0])
            sector_elements=list(copies)
            grid_elements=[hub[0]]+[h[0] for h,_ in neighbours]
            copies+=grid_elements
            allboxes=[v[2] for v in bounds if v[0] in copies]
            x=min(q[0] for q in allboxes);y=min(q[1] for q in allboxes)
            X=max(q[0]+q[2] for q in allboxes);Y=max(q[1]+q[3] for q in allboxes)
            ox,oy=map(float,root.get("viewBox","0 0 612 792").split()[:2])
            box=[round(x+ox-.8,3),round(y+oy-.8,3),round(X-x+1.6,3),round(Y-y+1.6,3)]
            source=path.relative_to(ROOT).as_posix()
            found[(a,b,span)].append({"source":source,"viewBox":box,"elements":copies,"sectorElements":sector_elements,"gridElements":grid_elements,
                "center":[round(c[0]+ox,4),round(c[1]+oy,4)]})
            sources[source]=builder.sha(path)
    entries=[]
    for (a,b,span),examples in sorted(found.items()):
        # Prefer a compact symbol and retain alternative source locations.
        examples.sort(key=lambda e:(e["viewBox"][2]*e["viewBox"][3],e["source"]))
        best=examples[0]
        entries.append({"id":f"arc-{a:03d}-{b:03d}","kind":"weapon-arc",
            "label":"360° · All round" if span==360 else f"{a}°–{b}° · {span}°","start":a,"end":b,"coverageDegrees":span,
            **best,"status":"source-selection","occurrences":len(examples)})
    if not entries:raise ValueError("No source arcs identified")
    (OUT/"arc-catalogue.json").write_text(json.dumps({"version":1,"sources":sources,"entries":add_rotations(entries)},
        ensure_ascii=False,indent=2)+"\n")
    print(f"Indexed {len(entries)} arc orientations including rotated source artwork.")

if __name__=="__main__":main()
