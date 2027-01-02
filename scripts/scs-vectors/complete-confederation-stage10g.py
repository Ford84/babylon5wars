"""Complete the Stage 10.3G visual sheet from the reviewed aligned SVG.

Preserve the original page and hull. Separate the previously shared shield
symbols into independent, labelled damage tracks. Requires lxml.
"""
import argparse
import copy
import hashlib
import json
import re
from pathlib import Path
from lxml import etree as ET

SOURCE_SHA256 = "edd52c63d2f69eb743b38034613c36b7cdf64b919f64a9bfaa9d08e83a12ddb1"
NS = "http://www.w3.org/2000/svg"
XLINK = "{http://www.w3.org/1999/xlink}href"
INK = "#231f20"
CELL = 6.75
DIGITS = {"0":54,"1":57,"2":32,"3":34,"4":63,"5":53,"6":64,"7":99,"8":52,"9":97,
          "/":33,"+":48}

def element(tag, **attrs):
    return ET.Element("{"+NS+"}"+tag, {k.replace("_","-"):str(v) for k,v in attrs.items()})

def append(parent, tag, **attrs):
    e = element(tag, **attrs)
    parent.append(e)
    return e

def visible(e):
    return not any(a.get("display")=="none" or "display:none" in a.get("style","")
                   for a in [e,*e.iterancestors()])

def position_of(t):
    m=re.match(r"translate\(([-.\d]+) ([-.\d]+)\)",t)
    return tuple(map(float,m.groups())) if m else None

def glyph_group(root, position):
    matches = []
    for g in root.xpath('//*[local-name()="g"]'):
        if len(g) and all(ET.QName(c).localname=="use" for c in g):
            if position_of(g[0].get("transform","")) == position_of(position):
                matches.append(g)
    if len(matches)!=1:
        raise ValueError(f"Expected one glyph group at {position}, got {len(matches)}")
    return matches[0]

def remove(e):
    e.getparent().remove(e)

def prefix(e, t):
    e.set("transform", (t+" "+e.get("transform","")).strip())

def update_header(root):
    # Retain the outlined City face and its original field labels.
    fields = [
        ("218.7915","-706.1694",4,"2247"),
        ("218.7915","-696.1694",3,"1175"),
        ("218.7915","-686.1694",3,"222"),
        ("303.5","-696.1279",1,"2"),
        ("303.5","-676.1279",3,"2+2"),
        ("407","-716.1279",2,"12/8/4"),
        ("407","-706.1279",2,"19/15/11"),
        ("407","-696.1279",3,"4/1"),
        ("407","-676.1279",2,"+7"),
    ]
    groups = []
    for g in root.xpath('//*[local-name()="g"]'):
        if len(g) and all(ET.QName(c).localname=="use" for c in g):
            groups.append(g)
    for x,y,n,value in fields:
        # Some values precede "Thrust", so select the numeric run rather than
        # assuming it is at the end of the line.
        matches=[g for g in groups if position_of(g[0].get("transform","")) == (float(x),float(y))
                 and "scale(0.009" in g[0].get("transform","")]
        if len(matches)!=1:
            raise ValueError(f"Missing header field {x} {y}")
        g=matches[0]
        children=list(g)
        digits=set(str(v) for v in DIGITS.values())
        runs=[]
        for i,c in enumerate(children):
            glyph=c.get(XLINK,"").rsplit("-",1)[-1]
            if glyph in digits:
                if i and runs and runs[-1][-1]==i-1: runs[-1].append(i)
                else: runs.append([i])
        # The last numeric run is the field value for these lines.
        if not runs: raise ValueError("Missing numeric run")
        run=runs[-1]
        if len(run)!=n: raise ValueError(f"Unexpected value length {x} {y}: {len(run)}")
        first=children[run[0]]
        m=re.match(r"translate\(([-.\d]+) ([-.\d]+)\)",first.get("transform"))
        start,baseline=map(float,m.groups())
        insertion=run[0]
        for i in reversed(run): g.remove(children[i])
        for i,ch in enumerate(value):
            c=copy.deepcopy(first)
            c.set(XLINK,"#scs-actual-glyph-"+str(DIGITS[ch]))
            c.set("transform",f"translate({start+i*4.878:.8f} {baseline:.8f}) scale(0.009 -0.009)")
            g.insert(insertion+i,c)
        # The longer defence profiles must remain inside the combat panel.
        if x=="407" and y in ("-716.1279","-706.1279"):
            last=list(g)[insertion+len(value)-1]
            end=start+(len(value)-1)*4.878+4.878
            if end>497:
                sx=(497-407)/(end-407)
                prefix(g,f"translate(407 0) scale({sx:.6f} 1) translate(-407 0)")
    # Movement ratios have the same glyph count and positions as the donor.
    for y,old,new in [("-716.1279","2/3","1/4"),("-706.1279","2/3","1/2")]:
        g=glyph_group(root,f"translate(303.50000000 {y})")
        seq=[c.get(XLINK,"").rsplit("-",1)[-1] for c in g]
        needle=[str(DIGITS[c]) for c in old]
        found=[i for i in range(len(seq)-len(needle)+1) if seq[i:i+len(needle)]==needle]
        if len(found)!=1: raise ValueError("Movement ratio not found")
        for i,ch in enumerate(new):
            g[found[0]+i].set(XLINK,"#scs-actual-glyph-"+str(DIGITS[ch]))
    # Roll 3+3 becomes 2+2.
    g=glyph_group(root,"translate(303.50000000 -676.1279)")
    for c in g:
        if c.get(XLINK)=="#scs-actual-glyph-34": c.set(XLINK,"#scs-actual-glyph-32")
    # Replace the donor classification with the approved patrol cruiser title.
    g=glyph_group(root,"translate(218.7915 -716.1694)")
    first=g[6]
    start,baseline=position_of(first.get("transform"))
    for c in list(g)[6:]: g.remove(c)
    letters={"P":(45,4.32),"a":(41,4.122),"t":(30,2.439),"r":(25,3.375),
             "o":(28,4.122),"l":(40,2.25),"C":(27,4.5),"u":(24,4.5),
             "i":(46,2.25),"s":(29,3.753),"e":(37,3.933)}
    x=start
    for ch in "Patrol Cruiser":
        if ch==" ":
            x+=3.016
            continue
        glyph,advance=letters[ch]
        c=copy.deepcopy(first)
        c.set(XLINK,"#scs-actual-glyph-"+str(glyph))
        c.set("transform",f"translate({x:.8f} {baseline:.8f}) scale(0.009 -0.009)")
        g.append(c)
        x+=advance
    # A compact turn chart using the approved twelve-speed values.
    overlay=element("g",data_stage10g_header="turn-chart")
    append(overlay,"rect",x=215.5,y=118.5,width=284,height=25,fill="white",stroke=INK,stroke_width=".6")
    append(overlay,"rect",x=215.5,y=118.5,width=284,height=8.5,fill=INK)
    rows=[("Speed",list(range(1,13))),("Turn Cost",[1,1,1,1,2,2,2,2,3,3,3,3]),
          ("Turn Delay",[1,1,2,2,3,3,4,4,5,5,6,6])]
    for j,(label,values) in enumerate(rows):
        y=125.1+j*8.0
        colour="white" if j==0 else INK
        t=append(overlay,"text",x=219,y=y,font_family="monospace",font_size="6.6",fill=colour)
        t.text=label
        for i,v in enumerate(values):
            t=append(overlay,"text",x=f"{282+i*18.75:.2f}",y=y,font_family="monospace",
                     font_size="6.6",text_anchor="middle",fill=colour)
            t.text=str(v)
    return overlay

def card_label(g, label, armour, x, y):
    t=append(g,"text",x=x,y=y,font_family="Arial, sans-serif",font_size="6.2",
             font_weight="bold",fill=INK,data_system_label=label)
    t.text=label
    append(g,"circle",cx=x+42,cy=y-2, r="3.5",fill="white",stroke=INK,stroke_width=".9")
    t=append(g,"text",x=x+42,y=y+.15,font_family="Arial, sans-serif",font_size="6.1",
             text_anchor="middle",fill=INK)
    t.text=str(armour)

def grid(g, system, x, y, count, cols):
    for i in range(count):
        append(g,"rect",x=f"{x+(i%cols)*CELL:.3f}",y=f"{y+(i//cols)*CELL:.3f}",
               width=CELL,height=CELL,fill="white",stroke=INK,stroke_width=".75",
               data_variant_cell=f"{system}:{i+1}",data_source_cell=f"{system}:{i+1}",
               data_scs_vector=system,data_layer="cells")

def run(source, spec_path, output):
    raw=Path(source).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_SHA256:
        raise ValueError("Review the layout before using another source")
    spec=json.loads(Path(spec_path).read_text())
    systems=spec["systems"]
    root=ET.fromstring(raw)
    # The donor used the same deflector vector for two distinct system types.
    for e in list(root.xpath('//*[@data-scs-vector]')):
        if e.get("data-scs-vector","").startswith("deflector."): remove(e)
    for e in list(root.xpath('//*[@data-stage10g-system-label]')):
        if e.get("data-stage10g-system-label","").startswith("deflector."): remove(e)
    for pos in ["translate(431.64940000 -454.28130000)","translate(186.99800000 -454.28130000)",
                "translate(481.99800000 -190.97850000)","translate(135.00590000 -190.97850000)"]:
        remove(glyph_group(root,pos))
    # Match each remaining visible donor track to one approved system.
    mapping={"structure.forward":"forward_structure","structure.primary":"primary_structure",
             "structure.aft":"aft_structure","sensor":"sensors","shield-generator":"regen_generator",
             "thruster.1":"aft_thrust_1","thruster.3":"aft_thrust_2",
             "engine":"engine","reactor":"reactor","command":"command","hangar":"hangar","tractor":"tractor",
             "photon_forward":"photon_forward","photon_aft":"photon_aft"}
    mapping.update({f"warp-engine.{i}":f"warp_{i}" for i in range(1,5)})
    for p,n in [("phaser",8),("interceptor",10),("heavy_interceptor",4)]:
        mapping.update({f"{p}_{i}":f"{p}_{i}" for i in range(n)})
    for e in root.xpath('//*[@data-source-cell and @fill="white" or @data-source-cell and @fill="#ffffff"]'):
        if not visible(e): continue
        name=e.get("data-scs-vector")
        if name not in mapping: raise ValueError("Unmapped visible track: "+str(name))
        system=mapping[name]
        index=int(e.get("data-source-cell").rsplit(":",1)[-1])
        e.set("data-variant-cell",f"{system}:{index}")
    # Correct arc placement where the previous pass intersected the artwork.
    for name,dx,dy in [("interceptor_4",0,24),("interceptor_5",0,24),
                       ("heavy_interceptor_2",-7.8,0),("heavy_interceptor_3",7.8,0)]:
        arcs=root.xpath('//*[@data-stage10e-corrected-arc=$n]',n=name)
        if len(arcs)!=1: raise ValueError("Missing arc "+name)
        arc=arcs[0]
        prefix(arc,f"translate({dx} {dy})")
        for label in arc.xpath('./*[local-name()="text"]'):
            ox,oy= {"interceptor_4":(-16,-24),"interceptor_5":(16,-24),
                    "heavy_interceptor_2":(49.3,-16),"heavy_interceptor_3":(-73.8,-16)}[name]
            label.set("transform",label.get("transform","")+f" translate({ox} {oy})")
    # Clear the sensor panel and the adjacent donor panels.
    for name in ("interceptor_0","interceptor_1"):
        for g in root.xpath('//*[@data-stage10g-positioned=$n]',n=name):
            prefix(g,"translate(0 12)")
    # Give the warp outlines clearance around the complete damage grids.
    for i,cx in enumerate((201.815,239.205,387.035,424.435),1):
        name=f"warp-engine.{i}"
        for p in root.xpath('//*[@data-scs-vector=$n and @data-layer="body"]',n=name):
            prefix(p,f"translate({cx} 530.9) scale(1.08 1.04) translate({-cx} -530.9)")
        for p in root.xpath('//*[@data-scs-vector=$n and @data-layer="armour"]',n=name):
            prefix(p,"translate(0 7)")
        for p in root.xpath('//*[@data-stage10f-armour=$n]',n=name):
            prefix(p,"translate(0 7)")
    # The primary armour badge occupied the space needed for the AFT heading.
    for p in root.xpath('//*[@data-scs-vector="structure.primary" and @data-layer="armour"] | //*[@data-stage10f-armour="structure.primary"]'):
        prefix(p,"translate(50 -15)")
    # Section labels are original outlined glyphs.
    prefix(glyph_group(root,"translate(284.25100000 -359.32520000)"),"translate(0 -27)")
    prefix(glyph_group(root,"translate(300.87300000 -286.28710000)"),"translate(0 -20)")
    # Replace the donor's four capacity labels.
    overlay=element("g",data_stage10g_complete="true")
    for face,pos,x,y in [
        ("forward","translate(276.27780000 -625.47020000)",284.4,163.5),
        ("starboard","translate(500.31250000 -358.58010000)",508.4,430.4),
        ("aft","translate(277.02440000 -42.07810000)",285.1,746.9),
        ("port","translate(113.67920000 -349.78320000)",121.8,439.2)]:
        remove(glyph_group(root,pos))
        t=append(overlay,"text",x=x,y=y+2.4,font_family="Arial, sans-serif",font_size="8.5",
                 text_anchor="middle",fill=INK,data_shield_capacity=spec["projectors"][0]["capacity"])
        t.text=str(spec["projectors"][0]["capacity"])
        t.set("data-shield-face",face)
    # Place the paired tracks near their original four symbols.
    for regen,x,y in [(3,213,296),(0,369,296),(2,136,581),(1,446,581)]:
        g=append(overlay,"g",data_shield_pair=regen)
        append(g,"rect",x=x,y=y,width="54",height="44",rx="2",fill="white",stroke=INK,stroke_width="1")
        for system,label,count,cols,ty,gy in [
            (f"regen_{regen}",f"REGEN {regen}",7,7,8,10),
            (f"hybrid_{regen}",f"HYBRID {regen}",12,6,25,27)]:
            track=append(g,"g",data_variant_system=system)
            card_label(track,label,systems[system][1],x+3,y+ty)
            grid(track,system,x+3,y+gy,count,cols)
    # Centre-aft jump engine, using the source engine outline at icon scale.
    jump=append(overlay,"g",data_variant_system="jump_aft_centre")
    append(jump,"rect",x="279",y="633",width="78",height="43",rx="2",fill="white",stroke=INK,stroke_width="1")
    t=append(jump,"text",x="282",y="641",font_family="Arial, sans-serif",font_size="6.2",font_weight="bold",fill=INK,
             data_system_label="jump_aft_centre")
    t.text="JUMP ENGINE"
    append(jump,"circle",cx="352",cy="639",r="3.5",fill="white",stroke=INK,stroke_width=".9")
    t=append(jump,"text",x="352",y="641.1",font_family="Arial, sans-serif",font_size="6.1",text_anchor="middle",fill=INK)
    t.text=str(systems["jump_aft_centre"][1])
    icon=append(jump,"g",transform="translate(282 645) scale(.62 .68) translate(-219.12 -420.72)")
    for p in root.xpath('//*[@data-scs-vector="engine" and @data-layer="body"]'):
        q=copy.deepcopy(p)
        for key in list(q.attrib):
            if key.startswith("data-") or key=="id": del q.attrib[key]
        icon.append(q)
    grid(jump,"jump_aft_centre",306,645,28,7)
    overlay.append(update_header(root))
    # Special notes use the spare panel while retaining its original border.
    append(overlay,"rect",x="109",y="148.5",width="92",height="20",fill="white")
    for i,line in enumerate(["Gravitic, Impulse and Warp Drives","Regenerative and EM/Gravitic Shields","Interceptor Web 4  |  Jump Delay 24"]):
        t=append(overlay,"text",x="111",y=str(155.7+i*5.5),font_family="Arial, sans-serif",font_size="5.2",fill=INK)
        t.text=line
    root.append(overlay)
    root.set("data-stage10g-layout","complete-variant-tracks")
    ET.ElementTree(root).write(output,encoding="utf-8",xml_declaration=True)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("source")
    p.add_argument("spec")
    p.add_argument("output")
    a=p.parse_args()
    run(a.source,a.spec,a.output)
