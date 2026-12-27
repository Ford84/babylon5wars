"""Align the reviewed Stage 10.3G sheet's twin-prong symbols and system labels.

All coordinates are in SVG page units. Damage grids and source path data are
unchanged. Requires lxml. The input is the reviewed presentation SVG.
"""
import argparse
import hashlib
import math
from lxml import etree as ET

CENTRES = {'interceptor_0': [187.0, 280.0], 'interceptor_1': [449.0, 280.0], 'interceptor_2': [280.018, 225.664], 'interceptor_3': [355.982, 225.664], 'interceptor_4': [160.0, 738.0], 'interceptor_5': [476.0, 738.0], 'interceptor_6': [166.35, 337.365], 'interceptor_7': [161.096, 372.521], 'interceptor_8': [469.65, 337.365], 'interceptor_9': [474.904, 372.521], 'heavy_interceptor_0': [163.885, 407.957], 'heavy_interceptor_1': [472.115, 407.957], 'heavy_interceptor_2': [174.573, 441.858], 'heavy_interceptor_3': [461.427, 441.858]}

SOURCE_SHA256 = "24e823be2e63a6a009aeebd28ae94cef29325789272cf222b18a1a320c10202e"
XLINK = "{http://www.w3.org/1999/xlink}href"

# Page bounds measured in the reviewed sheet. Label bounds are those of the
# original outlined numerals, before moving them with their systems.
SYSTEMS = {
    "sensor": ([219.21, 376.98, 24.94, 17.83], [220.82, 378.42, 21.75, 15],
               "translate(231.69040000 -419.33150000)", [232.9, 366.5, 6.3, 6.2]),
    "engine": ([219.12, 420.72, 31.67, 31.83], [220.70, 422.38, 28.50, 28.50],
               "translate(231.73490000 -340.26370000)", [232.2, 446.0, 6.2, 5.9]),
    "shield-generator": ([375.24, 372.03, 35.43, 49.50], [378.70, 375.79, 28.50, 42],
                         "translate(388.99800000 -417.66360000)", [389.7, 368.2, 6.8, 6.2]),
    "hangar": ([380.16, 472.89, 24.79, 18.13], [381.69, 474.36, 21.75, 15],
               "translate(389.57810000 -295.21480000)", [392.6, 491.6, 0.7, 5.2]),
    "thruster.1": ([251.21, 567.33, 35.77, 42.88], [254.85, 570.92, 28.5, 35.25],
                   "translate(269.89990000 -227.93850000)", [270.4, 559.9, 4.4, 4.3]),
    "thruster.3": ([338.95, 567.33, 35.77, 42.88], [342.59, 570.92, 28.50, 35.25],
                   "translate(350.89260000 -227.93850000)", [351.4, 559.9, 4.4, 4.3]),
}
# Old mount numbers have been superseded by the 24 attached arc labels.
LEGACY = {
    "translate(153.72020000 -207.77730000)", "translate(453.41020000 -207.77730000)",
    "translate(138.00540000 -104.43650000)", "translate(473.36130000 -105.76170000)",
    "translate(159.17820000 -476.10740000)", "translate(451.66310000 -475.60740000)",
    "translate(249.68070000 -579.94530000)", "translate(366.99020000 -580.27880000)",
    "translate(221.01370000 -567.94530000)", "translate(395.32420000 -568.27880000)",
    "translate(279.99800000 -575.63770000)", "translate(339.99800000 -575.63770000)",
    "translate(267.06840000 -128.63770000)", "translate(349.05270000 -128.63770000)",
}

def prefix(element, transform):
    element.set("transform", (transform + " " + element.get("transform", "")).strip())

def original_number(root, position):
    matches = []
    for g in root.xpath('//*[local-name()="g"]'):
        children = list(g)
        if not children or any(ET.QName(c).localname != "use" or
                               not c.get(XLINK, "").startswith("#scs-actual-glyph-")
                               for c in children):
            continue
        if children[0].get("transform", "").startswith(position + " "):
            matches.append(g)
    if len(matches) != 1:
        raise ValueError(f"Expected one original numeral at {position}, found {len(matches)}")
    return matches[0]

def run(source, output):
    raw = open(source, "rb").read()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA256:
        raise ValueError("Review the geometry before using a different source")
    root = ET.fromstring(raw)
    # Retire the original armour numerals where replacement badges exist.
    # Preserve the shield arcs and the still-original deflector/shield badges.
    import re
    preserved = {
        "translate(388.99800000 -417.66360000)",
        "translate(429.66410000 -412.30370000)",
        "translate(431.64940000 -454.28130000)",
        "translate(186.99800000 -454.28130000)",
        "translate(481.99800000 -190.97850000)",
        "translate(135.00590000 -190.97850000)",
        "translate(231.69040000 -419.33150000)",
        "translate(188.06880000 -487.18020000)",
        "translate(433.05370000 -486.52880000)",
        "translate(159.47220000 -177.83590000)",
        "translate(459.16210000 -177.83590000)",
    }
    for g in list(root.xpath('//*[local-name()="g"]')):
        children = list(g)
        if not children or any(ET.QName(c).localname != "use" for c in children):
            continue
        first = children[0]
        t = first.get("transform", "")
        glyph = first.get(XLINK, "")
        if "scale(0.005859375" not in t or glyph.rsplit("-", 1)[-1] not in {"127", "148", "149"}:
            continue
        if g.get("data-stage10f-armour") or any(a.get("data-stage10f-armour") for a in g.iterancestors()):
            continue
        pos = t.split(" scale")[0]
        coords = re.fullmatch(r"translate\(([-.\d]+) ([-.\d]+)\)", pos)
        if not coords:
            continue
        x, y = float(coords[1]), 792 + float(coords[2])
        if 140 < x < 500 and 200 < y < 700 and pos not in preserved:
            g.getparent().remove(g)
    for name in [f"interceptor_{i}" for i in range(10)] + [f"heavy_interceptor_{i}" for i in range(4)]:
        groups = root.xpath('//*[@data-stage10g-positioned=$n]', n=name)
        if not groups:
            raise ValueError("Missing mount " + name)
        # The old pass used the flat end as the front. Rotate around the
        # damage-grid centre, so the protruding end now follows the heading.
        # Original page centres of these grids, prior to group translation.
        cx, cy = CENTRES[name]
        for group in groups:
            ox, oy = translation(group)
            px, py = cx - ox, cy - oy
            for e in group:
                if e.get("data-interceptor-artwork") == name or (
                    e.get("data-scs-vector") == name and e.get("data-layer") != "armour"
                ):
                    prefix(e, f"rotate(180 {px:.5f} {py:.5f})")
                elif e.get("data-stage10e-corrected-arc") == name:
                    h = math.radians(float(group.get("data-stage10g-heading")))
                    prefix(e, f"translate({11.25*math.cos(h):.5f} {11.25*math.sin(h):.5f})")
            group.set("data-stage10g-prongs", "forward")
    for position in sorted(LEGACY):
        g = original_number(root, position)
        g.getparent().remove(g)
    for name, (body, cells, position, label) in SYSTEMS.items():
        g = original_number(root, position)
        bx, by, bw, bh = body
        cx, cy, cw, ch = cells
        # Reserve a readable numeral row above the damage grid. Only the
        # outline is stretched, leaving every damage cell at its original size.
        top = min(by, cy - 10)
        bottom = by + bh
        sy = (bottom - top) / bh
        transform = f"translate(0 {bottom:.5f}) scale(1 {sy:.7f}) translate(0 {-bottom:.5f})"
        paths = root.xpath('//*[@data-scs-vector=$n and @data-layer="body"]', n=name)
        if not paths:
            raise ValueError("Missing body " + name)
        for path in paths:
            prefix(path, transform)
        lx, ly, lw, lh = label
        dx = cx + cw/2 - (lx + lw/2)
        dy = cy - 4.8 - (ly + lh/2)
        prefix(g, f"translate({dx:.5f} {dy:.5f})")
        g.set("data-stage10g-system-label", name)
    # The source's centre thruster is retired in this variant.
    g = original_number(root, "translate(310.39260000 -227.93850000)")
    g.getparent().remove(g)
    # The command badge numeral was moved in the previous pass while its
    # outline remained at the original position.
    for path in root.xpath('//*[@data-scs-vector="command" and @data-layer="armour"]'):
        prefix(path, "translate(15.6 -29)")
    # Keep mount numbers clear of the sensor table, weapon panel and shield icon.
    for name, dx, dy in [("interceptor_0", -14, 24), ("interceptor_1", 19, 24),
                         ("interceptor_8", -10, 12), ("photon_forward", 18, 16)]:
        for arc in root.xpath('//*[@data-stage10e-corrected-arc=$n]', n=name):
            for label in arc.xpath('./*[local-name()="text"]'):
                label.set("transform", label.get("transform", "") + f" translate({dx} {dy})")
    # The deflector power numerals belong above their own damage grids.
    deflectors = {
        "deflector.1": ([175.47, 301.76, 31.65, 24.02], [180.4, 306.27, 21.75, 15], "translate(188.06880000 -487.18020000)", [188.6, 299.6, 6.8, 6.2]),
        "deflector.2": ([420.45, 302.41, 31.65, 24.02], [425.39, 306.92, 21.75, 15], "translate(433.05370000 -486.52880000)", [433.6, 300.3, 6.8, 6.2]),
        "deflector.3": ([146.87, 587.21, 31.65, 24.02], [151.81, 591.72, 21.75, 15], "translate(159.47220000 -177.83590000)", [160.1, 608, 6.8, 6.2]),
        "deflector.4": ([446.56, 587.21, 31.65, 24.02], [451.5, 591.72, 21.75, 15], "translate(459.16210000 -177.83590000)", [459.8, 608, 6.8, 6.2]),
    }
    for name, (body, cells, position, label) in deflectors.items():
        g = original_number(root, position)
        bx, by, bw, bh = body
        cx, cy, cw, ch = cells
        top = min(by, cy - 10)
        bottom = by + bh
        sy = (bottom - top) / bh
        for path in root.xpath('//*[@data-scs-vector=$n and @data-layer="body"]', n=name):
            prefix(path, f"translate(0 {bottom:.5f}) scale(1 {sy:.7f}) translate(0 {-bottom:.5f})")
        lx, ly, lw, lh = label
        prefix(g, f"translate({cx+cw/2-lx-lw/2:.5f} {cy-4.8-ly-lh/2:.5f})")
        g.set("data-stage10g-system-label", name)
    root.set("data-stage10g-layout", "prongs-and-system-labels")
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)

def translation(group):
    import re
    x = y = 0
    for a in [group, *group.iterancestors()]:
        for match in re.finditer(r"translate\(([^)]*)\)", a.get("transform", "")):
            values = [float(v) for v in re.split(r"[ ,]+", match.group(1).strip())]
            x += values[0]
            y += values[1] if len(values) > 1 else 0
    return x, y

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("source")
    p.add_argument("output")
    args = p.parse_args()
    run(args.source, args.output)
