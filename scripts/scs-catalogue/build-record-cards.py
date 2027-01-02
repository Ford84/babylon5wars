"""Lay out every registered weapon record using the source card frame.

Requires the existing SCS FontTools dependency. These are generated data cards,
not transcriptions of printed artwork. No weapon icon or armour is inferred.
"""
import copy
import hashlib
import json
import pathlib
import textwrap
import xml.etree.ElementTree as ET
from fontTools.ttLib import TTFont

ROOT=pathlib.Path(__file__).resolve().parents[2]
CAT=ROOT/"assets/scs-catalogue"
S="{http://www.w3.org/2000/svg}"
ET.register_namespace("",S[1:-1])

def main():
    font=TTFont(ROOT/"public/fonts/city-medium.ttf")
    cmap=font.getBestCmap()
    metrics=font["hmtx"].metrics
    units=font["head"].unitsPerEm
    def width(s,size):
        return sum(metrics[cmap.get(ord(c),".notdef")][0] for c in s)*size/units
    def wrap(s,size,limit):
        lines=[];line=""
        for word in str(s).split():
            if line and width(line+" "+word,size)>limit:lines.append(line);line=""
            for char in ((" " if line else "")+word):
                if line and width(line+char,size)>limit:lines.append(line);line=""
                line+=char
        if line:lines.append(line)
        return lines
    template=ET.parse(CAT/"medium-laser-cannon.svg").getroot().find(S+"g")
    frame=[copy.deepcopy(n) for n in list(template)[:2]]
    records=json.loads((CAT/"weapon-records.json").read_text())
    folder=CAT/"record-cards";folder.mkdir(exist_ok=True)
    index=[]
    for wid,w in sorted(records.items()):
        title=wrap(w.get("name",wid),9,83)
        rows=[]
        def add(label,value):
            if value is None:return
            if isinstance(value,list):value=", ".join(map(str,value))
            rows.extend(wrap(label+": "+str(value),6.75,83))
        add("Class",w.get("class"))
        add("Modes",w.get("modes"))
        add("Damage",w.get("damage",w.get("fixedDamage")))
        if w.get("damageDice"):
            d=w["damageDice"]
            add("Damage dice",f'{d.get("count")}D{d.get("sides")}'+
                (f'+{d["bonus"]}' if d.get("bonus") else ""))
        if not w.get("damage") and not w.get("damageDice"):
            for option in w.get("firingOptions",[]):
                a=option.get("accuracyDamage")
                if a:
                    add("Accuracy damage",f'x{a["multiplier"]}, +{a["bonus"]}, max X {a["maximumX"]}')
        add("Range",w.get("range"))
        add("Travel range",w.get("maximumTravelRange"))
        add("Capacity",w.get("capacity"))
        add("Launch rate",w.get("launchRate"))
        add("Reload rate",w.get("reloadRate"))
        if w.get("rangePenaltyPerHex") is not None:
            add("Range penalty",str(w["rangePenaltyPerHex"])+
                (" per "+str(w["rangeHexesPerStep"])+" hexes" if w.get("rangeHexesPerStep") else ""))
        add("Max range",w.get("maximumRange"))
        if isinstance(w.get("fireControl"),list):
            add("Fire control","/".join("n/a" if x is None else str(x) for x in w["fireControl"]))
        if "intercept" in w:add("Intercept","n/a" if w["intercept"] is None else w["intercept"])
        add("Rate of fire",w.get("rateOfFire"))
        add("Power",w.get("powerRequired"))
        add("Arming turns",w.get("armingTurns"))
        height=max(59.7,12+len(title)*10+len(rows)*8.3)
        svg=ET.Element(S+"svg",{"viewBox":f"0 0 91 {height:.3f}","width":"91","height":f"{height:.3f}"})
        g=ET.SubElement(svg,S+"g",{"transform":f"scale(1 {height/59.7:.8f}) translate(-505.5 -76.8)"})
        g.extend(copy.deepcopy(frame))
        y=10
        for line in title:
            t=ET.SubElement(svg,S+"text",{"x":"3","y":str(y),"font-family":"City","font-weight":"500","font-size":"9","fill":"#231f20"})
            t.text=line;y+=10
        for line in rows:
            t=ET.SubElement(svg,S+"text",{"x":"3","y":f"{y:.2f}","font-family":"City","font-weight":"500","font-size":"6.75","fill":"#231f20"})
            t.text=line;y+=8.3
        raw=ET.tostring(svg,encoding="utf-8",xml_declaration=True)
        file="record-cards/"+wid+".svg"
        (CAT/file).write_bytes(raw)
        index.append({"id":"weapon-record-"+wid,"kind":"weapon-card","label":w.get("name",wid),
                      "weaponId":wid,"file":file,"sha256":hashlib.sha256(raw).hexdigest(),
                      "viewBox":[0,0,91,round(height,3)],"fields":{},"status":"generated-from-record"})
    (CAT/"record-cards.json").write_text(json.dumps(index,indent=2)+"\n")
    font.close()

if __name__=="__main__":main()
