"""Locate the rectangular border of source weapon cards in SVG coordinates."""
import math
import re

S = "{http://www.w3.org/2000/svg}"
NUM = r"[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?"
IDENTITY = (1, 0, 0, 1, 0, 0)


def multiply(a, b):
    A,B,C,D,E,F=a; g,h,i,j,k,l=b
    return (A*g+C*h, B*g+D*h, A*i+C*j, B*i+D*j, A*k+C*l+E, B*k+D*l+F)


def transform(value):
    result=IDENTITY
    for name,args in re.findall(r"([A-Za-z]+)\s*\(([^)]*)\)",value or ""):
        v=list(map(float,re.findall(NUM,args)))
        if name=="matrix" and len(v)==6: m=tuple(v)
        elif name=="translate" and len(v) in (1,2): m=(1,0,0,1,v[0],v[1] if len(v)==2 else 0)
        elif name=="scale" and len(v) in (1,2): m=(v[0],0,0,v[-1],0,0)
        elif name=="rotate" and len(v) in (1,3):
            a=math.radians(v[0]);c=math.cos(a);s=math.sin(a)
            m=(c,s,-s,c,0,0)
            if len(v)==3:
                x,y=v[1:];m=multiply(multiply((1,0,0,1,x,y),m),(1,0,0,1,-x,-y))
        else: return None
        result=multiply(result,m)
    return result


def rectangle_path(d):
    # Only straight, closed rectangular paths can serve as card frames.
    if re.sub(r"[MmLlHhVvZz]|"+NUM+r"|[\s,]","",d or ""): return None
    tokens=re.findall(r"[MmLlHhVvZz]|"+NUM,d or "")
    points=[]; x=y=0; command=None; closed=False; i=0
    while i<len(tokens):
        if tokens[i] in "MmLlHhVvZz":
            command=tokens[i];i+=1
            if command in "Zz": closed=True;break
        if not command: return None
        n=2 if command in "MmLl" else 1
        try: v=list(map(float,tokens[i:i+n]))
        except ValueError: return None
        if len(v)!=n:return None
        i+=n
        if command in "MmLl":
            x,y=(x+v[0],y+v[1]) if command.islower() else v
            if command=="M":command="L"
            elif command=="m":command="l"
        elif command in "Hh":x=x+v[0] if command=="h" else v[0]
        elif command in "Vv":y=y+v[0] if command=="v" else v[0]
        points.append((x,y))
    if not closed or i!=len(tokens): return None
    if len(points)==5 and points[0]==points[-1]:points.pop()
    return points if len(points)==4 else None


def find_frame(svg, viewbox):
    """Return top/bottom border centre lines relative to the card's viewBox.

    Unknown artwork is left unshared. No content is cropped or redrawn.
    """
    vx,vy,w,h=map(float,viewbox)
    candidates=[]
    def walk(node,parent,paint):
        if node.tag in (S+"defs",S+"clipPath",S+"mask",S+"symbol"):return
        local=transform(node.get("transform"))
        if local is None:return
        matrix=multiply(parent,local)
        style=dict(paint)
        style.update(dict(part.split(":",1) for part in node.get("style","").split(";") if ":" in part))
        for key in ("stroke","stroke-width"):
            if key in node.attrib:style[key]=node.get(key)
        pts=None
        if style.get("stroke","none") not in ("none",""):
            if node.tag==S+"path":pts=rectangle_path(node.get("d"))
            elif node.tag==S+"rect":
                try:
                    x=float(node.get("x",0));y=float(node.get("y",0))
                    a=float(node.get("width",0));b=float(node.get("height",0))
                    if a>0 and b>0 and not node.get("rx") and not node.get("ry"):
                        pts=[(x,y),(x+a,y),(x+a,y+b),(x,y+b)]
                except ValueError:pass
        if pts:
            a,b,c,d,e,f=matrix
            points=[(a*x+c*y+e,b*x+d*y+f) for x,y in pts]
            xs=[x for x,y in points];ys=[y for x,y in points]
            left,right,top,bottom=min(xs),max(xs),min(ys),max(ys)
            eps=0.002
            corners={(round(x,3),round(y,3)) for x,y in points}
            axis_aligned=(all(min(abs(x-left),abs(x-right))<eps and
                              min(abs(y-top),abs(y-bottom))<eps for x,y in points)
                          and len(corners)==4)
            if (axis_aligned and right-left>=w*.85 and bottom-top>=h*.8 and
                left>=vx-1 and right<=vx+w+1 and top>=vy-1 and bottom<=vy+h+1):
                try: stroke=float(style.get("stroke-width",1))
                except ValueError:stroke=0
                # The transformed width normal to a horizontal edge.
                stroke*=abs(a*d-b*c)/math.hypot(a,b) if math.hypot(a,b) else 0
                if stroke>0:
                    candidates.append(((right-left)*(bottom-top),top-vy,bottom-vy,stroke))
        for child in node:walk(child,matrix,style)
    walk(svg,IDENTITY,{})
    if not candidates:return None
    _,top,bottom,stroke=max(candidates)
    return {"top":top,"bottom":bottom,"stroke":stroke}
