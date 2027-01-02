"""Build the custom twin-linked Heavy Particle Cannon vectors from the pinned SCS.

The linked symbol uses two copies of the original Warlock key icon. The card
uses the original frame and power diamond, with City lettering outlined from
the bundled font. No printed damage grid is inferred for the custom mount.
"""
import importlib.util
import pathlib
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = ROOT / "assets/scs-catalogue"
S = "{http://www.w3.org/2000/svg}"
ET.register_namespace("", S[1:-1])
DONOR = "public/images/earth-warlock-live.svg"
SHA = "b1a61c2f5a7e116a6e64947c99d76ffc52c94e02e1405cbbce604303c310b887"
OUT = CAT / "custom-artwork"


def source():
    spec = importlib.util.spec_from_file_location("source_artwork", ROOT / "scripts/scs-catalogue/source-artwork.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.ROOT = ROOT
    return module


def prefix(root, prefix_text):
    import re
    ids = {n.get("id"): prefix_text + n.get("id") for n in root.iter() if n.get("id")}
    for node in root.iter():
        for key, value in list(node.attrib.items()):
            if key == "id":
                node.set(key, ids[value])
            elif key.split("}")[-1] == "href" and value.startswith("#"):
                node.set(key, "#" + ids[value[1:]])
            elif "url(" in value:
                node.set(key, re.sub(r"url\(#([^)]*)\)", lambda m: "url(#" + ids[m[1]] + ")", value))
    return root


def save(root, name):
    ET.ElementTree(root).write(OUT / name, encoding="utf-8", xml_declaration=True)


def icon(art):
    root = ET.Element(S + "svg", {"viewBox": "0 0 25 24", "width": "25", "height": "24"})
    ET.SubElement(root, S + "title").text = "Twin-linked Heavy Particle Cannon"
    ET.SubElement(root, S + "path", {"d": "M9 18.5H15", "fill": "none", "stroke": "#231f20", "stroke-width": ".2474"})
    for i, x in enumerate((0, 14)):
        donor = art.extract(DONOR, SHA, ["scscan1157", "scscan1158"], [25.5553, 641.776, 9.8575, 23.965], clip=True)
        prefix(donor, f"gun{i}-")
        group = ET.SubElement(root, S + "g", {"transform": f"translate({x - 25.5553} -641.776)"})
        group.extend(list(donor))
    return root


def lettering(font, parent, value, x, y, size, anchor="start"):
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    units = font["head"].unitsPerEm
    scale = size / units
    names = [cmap[ord(c)] for c in value]
    advance = sum(font["hmtx"].metrics[n][0] for n in names) * scale
    if anchor == "middle":
        x -= advance / 2
    group = ET.SubElement(parent, S + "g", {"aria-label": value, "fill": "#231f20"})
    pen = SVGPathPen(glyphs)
    for name in names:
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, y)))
        x += font["hmtx"].metrics[name][0] * scale
    ET.SubElement(group, S + "path", {"d": pen.getCommands()})
    return advance


def main():
    art = source()
    OUT.mkdir(parents=True, exist_ok=True)
    symbol = icon(art)
    save(symbol, "twin-linked-heavy-particle-cannon-icon.svg")
    card = ET.Element(S + "svg", {"viewBox": "0 0 104 78", "width": "104", "height": "78"})
    ET.SubElement(card, S + "title").text = "Twin-linked Heavy Particle Cannon"
    ET.SubElement(card, S + "desc").text = "Custom card derived from the Warlock Heavy Particle Cannon. Two separate raking volleys share the hit and location."
    frame = art.extract(DONOR, SHA, ["scscan2465", "scscan2466"], [502.3125, 79.75, 89.4375, 60])
    prefix(frame, "frame-")
    group = ET.SubElement(card, S + "g", {"transform": "translate(.5 .5) scale(1.1519214 1.2833333) translate(-502.3125 -79.75)"})
    group.extend(list(frame))
    diamond = art.extract(DONOR, SHA, ["scscan2475", "scscan2476"], [574, 94.5, 11, 11])
    prefix(diamond, "power-")
    group = ET.SubElement(card, S + "g", {"transform": "translate(95 27) translate(-579.375 -99.8125)"})
    group.extend(list(diamond))
    with TTFont(ROOT / "public/fonts/city-medium.ttf") as font:
        for value, y in (("Twin-linked", 9), ("Heavy Particle Cannon", 19)):
            assert lettering(font, card, value, 3, y, 9) < 98
        for value, y in (
            ("Class: Particle", 29), ("Mode: Linked / Raking", 36.5),
            ("Damage: 2 x (6d10+60)", 44), ("Range Penalty: -1 per 3 hexes", 51.5),
            ("Fire Control: +6/+4/+0", 59), ("Intercept Rating: n/a", 66.5),
            ("Rate of Fire: 1 per 6 turns", 74),
        ):
            assert lettering(font, card, value, 3, y, 6.75) < 86
        lettering(font, card, "18", 95, 29.3, 6.75, "middle")
    group = ET.SubElement(card, S + "g", {"transform": "translate(88 56) scale(.57)"})
    symbol = icon(art)
    prefix(symbol, "card-icon-")
    group.extend(list(symbol))
    save(card, "twin-linked-heavy-particle-cannon-card.svg")


if __name__ == "__main__":
    main()
