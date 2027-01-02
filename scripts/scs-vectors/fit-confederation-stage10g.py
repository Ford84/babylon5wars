"""Fit sheet component outlines and orient the weapon symbols for Stage 10.3G.

Requires lxml. The input is the reviewed positioned SVG. All geometry is in
page units. Damage cell IDs and arc definitions are retained.
"""
import argparse
import hashlib
import math
import re
from lxml import etree as ET

SOURCE_SHA256 = "d7331731eb82cb4d4191e673274460d7d5cf758dae5bb8bf722819df9fc69466"
BOUNDS = {
    'photon_forward': {'body': [306.197, 183.134, 23.6054, 56.6445], 'cells': [311.25, 207.5, 13.5, 27.001], 'badge': [315.516, 246.111, 5.51953, 6.29883]},
    'photon_aft': {'body': [306.197, 719.222, 23.6055, 56.6445], 'cells': [311.25, 724.499, 13.5, 27.002], 'badge': [314.996, 706.529, 5.51953, 6.29883]},
    'phaser_0': {'body': [199.402, 228.47, 23.6328, 49.707], 'cells': [204.177, 253.052, 13.498, 20.25], 'badge': [207.232, 284.284, 5.51953, 6.29883]},
    'phaser_1': {'body': [232.769, 204.67, 23.6328, 49.707], 'cells': [237.544, 229.252, 13.498, 20.25], 'badge': [241.933, 260.484, 5.51953, 6.29883]},
    'phaser_2': {'body': [380.183, 204.67, 23.6328, 49.7071], 'cells': [384.958, 229.252, 13.498, 20.25], 'badge': [388.563, 260.489, 5.51953, 6.29883]},
    'phaser_3': {'body': [413.549, 228.47, 23.6328, 49.7071], 'cells': [418.325, 253.052, 13.498, 20.25], 'badge': [422.264, 284.29, 5.51953, 6.29883]},
    'phaser_4': {'body': [198.476, 703.293, 23.6328, 49.707], 'cells': [203.251, 727.875, 13.498, 20.25], 'badge': [206.306, 759.106, 5.51953, 6.29883]},
    'phaser_5': {'body': [248.476, 703.293, 23.6328, 49.707], 'cells': [253.251, 727.875, 13.498, 20.25], 'badge': [257.64, 759.106, 5.51953, 6.29883]},
    'phaser_6': {'body': [364.476, 703.293, 23.6328, 49.7071], 'cells': [369.251, 727.875, 13.498, 20.25], 'badge': [372.856, 759.112, 5.51953, 6.29883]},
    'phaser_7': {'body': [414.476, 703.293, 23.6328, 49.7071], 'cells': [419.251, 727.875, 13.498, 20.25], 'badge': [423.19, 759.112, 5.51953, 6.29883]},
    'interceptor_0': {'art': [175.375, 268.375, 23.25, 34.5], 'cells': [180.25, 273.25, 13.5, 13.5], 'badge': [163.272, 276.296, 5.51953, 6.29883]},
    'interceptor_1': {'art': [437.375, 268.375, 23.25, 34.5], 'cells': [442.25, 273.25, 13.5, 13.5], 'badge': [467.272, 277.296, 5.51953, 6.29883]},
    'interceptor_2': {'art': [268.393, 214.038, 23.25, 34.5], 'cells': [273.268, 218.914, 13.5, 13.5], 'badge': [256.29, 221.959, 5.51953, 6.29883]},
    'interceptor_3': {'art': [344.357, 214.038, 23.25, 34.5], 'cells': [349.232, 218.914, 13.5, 13.5], 'badge': [374.253, 222.959, 5.51953, 6.29883]},
    'interceptor_4': {'art': [148.375, 726.375, 23.25, 34.5], 'cells': [153.25, 731.25, 13.5, 13.5], 'badge': [136.272, 734.296, 5.51953, 6.29883]},
    'interceptor_5': {'art': [464.375, 726.375, 23.25, 34.5], 'cells': [469.25, 731.25, 13.5, 13.5], 'badge': [494.272, 735.296, 5.51953, 6.29883]},
    'interceptor_6': {'art': [154.725, 325.74, 23.25, 34.5], 'cells': [159.6, 330.615, 13.5, 13.5], 'badge': [142.621, 333.661, 5.51953, 6.29883]},
    'interceptor_7': {'art': [149.471, 360.896, 23.25, 34.5], 'cells': [154.346, 365.771, 13.5, 13.5], 'badge': [179.367, 369.817, 5.51953, 6.29883]},
    'interceptor_8': {'art': [458.025, 325.74, 23.25, 34.5], 'cells': [462.9, 330.615, 13.5, 13.5], 'badge': [445.922, 333.661, 5.51953, 6.29883]},
    'interceptor_9': {'art': [463.279, 360.896, 23.25, 34.5], 'cells': [468.154, 365.771, 13.5, 13.5], 'badge': [493.176, 369.817, 5.51953, 6.29883]},
    'heavy_interceptor_0': {'art': [152.26, 396.332, 23.25, 34.5], 'cells': [157.135, 401.207, 13.5, 13.5], 'badge': [140.156, 404.253, 5.51953, 6.29883]},
    'heavy_interceptor_1': {'art': [460.49, 396.332, 23.25, 34.5], 'cells': [465.365, 401.207, 13.5, 13.5], 'badge': [490.387, 405.253, 5.51953, 6.29883]},
    'heavy_interceptor_2': {'art': [162.948, 430.233, 23.25, 34.5], 'cells': [167.823, 435.108, 13.5, 13.5], 'badge': [150.845, 438.153, 5.51953, 6.29883]},
    'heavy_interceptor_3': {'art': [449.802, 430.233, 23.25, 34.5], 'cells': [454.677, 435.108, 13.5, 13.5], 'badge': [479.698, 439.153, 5.51953, 6.29883]},
    'shield-generator': {'body': [362.469, 365.156, 61.4995, 37.2208], 'cells': [379.455, 376.541, 27.0, 40.5]},
    'deflector.1': {'body': [172.154, 291.267, 38.25, 33.75], 'cells': [181.154, 307.017, 20.25, 13.5]},
    'deflector.2': {'body': [417.139, 291.918, 38.25, 33.75], 'cells': [426.139, 307.668, 20.25, 13.5]},
    'deflector.3': {'body': [143.556, 587.967, 38.25, 33.75], 'cells': [152.556, 592.467, 20.25, 13.5]},
    'deflector.4': {'body': [443.246, 587.967, 38.25, 33.75], 'cells': [452.246, 592.467, 20.25, 13.5]},
    'thruster.1': {'body': [255.613, 556.286, 34.0898, 46.4414], 'cells': [255.599, 571.671, 27.001, 33.75], 'badge': [268.895, 604.472, 5.51953, 6.29883]},
    'thruster.3': {'body': [336.606, 556.286, 34.0898, 46.4414], 'cells': [343.341, 571.671, 27.0, 33.75], 'badge': [349.887, 604.472, 5.51953, 6.29883]},
    'warp-engine.1': {'body': [191.952, 530.902, 26.3007, 119.0704], 'cells': [191.686, 546.769, 20.25, 101.25], 'badge': [202.838, 651.701, 5.51953, 6.29883]},
    'warp-engine.2': {'body': [222.597, 530.902, 26.3008, 119.0704], 'cells': [229.081, 546.769, 20.25, 101.25], 'badge': [233.483, 651.701, 5.51953, 6.29883]},
    'warp-engine.3': {'body': [377.178, 530.91, 26.3008, 119.0704], 'cells': [376.912, 546.777, 20.25, 101.25], 'badge': [388.064, 651.709, 5.51953, 6.29883]},
    'warp-engine.4': {'body': [407.822, 530.91, 26.3007, 119.0704], 'cells': [414.307, 546.777, 20.25, 101.25], 'badge': [418.709, 651.709, 5.51953, 6.29883]},
}

BADGE_OFFSETS = {'photon_forward': [0.0, 29.0], 'photon_aft': [-21.0, 0.0], 'phaser_0': [0.0, 25.0], 'phaser_1': [0.0, 25.0], 'phaser_2': [0.0, 25.0], 'phaser_3': [-14.5, 25.11474], 'phaser_4': [0.0, -25.0], 'phaser_5': [0.0, -25.0], 'phaser_6': [0.0, -25.0], 'phaser_7': [0.0, -25.0], 'interceptor_0': [-21.0, 0.0], 'interceptor_1': [21.0, 0.0], 'interceptor_2': [0.0, 33.0], 'interceptor_3': [0.0, 33.0], 'interceptor_4': [-21.0, 0.0], 'interceptor_5': [-21.0, 0.0], 'interceptor_6': [0.0, -21.0], 'interceptor_7': [37.23909, -21.5], 'interceptor_8': [0.0, -21.0], 'interceptor_9': [-37.23909, -21.5], 'heavy_interceptor_0': [-45.0, 0.0], 'heavy_interceptor_1': [45.0, 0.0], 'heavy_interceptor_2': [0.0, 21.0], 'heavy_interceptor_3': [0.0, 21.0]}

def centre(box):
    x, y, w, h = box
    return x+w/2, y+h/2

def prefix(e, value):
    e.set("transform", (value+" "+e.get("transform", "")).strip())

def visible(e):
    return not any(a.get("display") == "none" or "display:none" in a.get("style", "")
                   for a in [e, *e.iterancestors()])

def translation(e):
    x = y = 0.0
    for a in [e, *e.iterancestors()]:
        t = a.get("transform", "")
        if not t:
            continue
        parts = re.findall(r"translate\(([^)]+)\)", t)
        if re.sub(r"translate\([^)]+\)", "", t).strip():
            raise ValueError("Unexpected mount transform: " + t)
        for part in parts:
            values = [float(v) for v in re.split(r"[ ,]+", part.strip())]
            x += values[0]
            y += values[1] if len(values)>1 else 0
    return x, y

def arc_origin_and_angle(group):
    shape = group[0]
    if shape.tag.endswith("circle"):
        return float(shape.get("cx")), float(shape.get("cy")), None
    nums = [float(n) for n in re.findall(r"[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", shape.get("d"))]
    # M apex, L start, A rx ry rotation large sweep end.
    cx, cy, sx, sy = nums[:4]
    ex, ey = nums[-2:]
    vx, vy = (sx+ex)/2-cx, (sy+ey)/2-cy
    if math.hypot(vx, vy) < 0.05:
        angle = math.degrees(math.atan2(sy-cy, sx-cx)) + (90 if nums[8] else -90)
    else:
        angle = math.degrees(math.atan2(vy, vx))
    return cx, cy, angle

def run(source, output):
    raw = open(source, "rb").read()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA256:
        raise ValueError("Review geometry before using a different source revision")
    root = ET.fromstring(raw)
    headings = {"photon_forward": -90, "photon_aft": 90}
    headings.update({f"phaser_{i}": -90 if i<4 else 90 for i in range(8)})
    headings.update({f"interceptor_{i}": -90 if i<4 else 90 if i<6 else 180 if i<8 else 0
                     for i in range(10)})
    headings.update({f"heavy_interceptor_{i}": 180 if i in (0,2) else 0 for i in range(4)})
    for name, heading in headings.items():
        bounds = BOUNDS[name]
        cx, cy = centre(bounds["cells"])
        glyph = bounds.get("body") or bounds["art"]
        # All source glyphs face up except the aft photon.
        natural = 90 if name == "photon_aft" else -90
        rotation = (heading-natural+180)%360-180
        forward = (glyph[1]+glyph[3]-cy) if natural == 90 else (cy-glyph[1])
        rear = (cy-glyph[1]) if natural == 90 else (glyph[1]+glyph[3]-cy)
        hx, hy = math.cos(math.radians(heading)), math.sin(math.radians(heading))
        groups = root.xpath('//*[@data-stage10g-positioned=$v]', v=name)
        if not groups:
            raise ValueError("Missing mount: " + name)
        for group in groups:
            ox, oy = translation(group)
            px, py = cx-ox, cy-oy
            for e in group:
                if e.get("data-scs-vector") == name or e.get("data-interceptor-artwork") == name:
                    if e.get("data-layer") == "armour":
                        bx, by = centre(bounds["badge"])
                        dx, dy = BADGE_OFFSETS[name]
                        tx, ty = cx+dx, cy+dy
                        prefix(e, f"translate({tx-bx:.5f} {ty-by:.5f})")
                    elif rotation:
                        prefix(e, f"rotate({rotation} {px:.5f} {py:.5f})")
                elif e.get("data-stage10e-corrected-arc") == name:
                    ax, ay, angle = arc_origin_and_angle(e)
                    delta = 0 if angle is None else (heading-angle+180)%360-180
                    nx, ny = px+hx*(forward+2), py+hy*(forward+2)
                    prefix(e, f"translate({nx:.5f} {ny:.5f}) rotate({delta:.5f}) translate({-ax:.5f} {-ay:.5f})")
                    # Keep the mount number upright and beyond the arc.
                    for label in e:
                        if label.tag.endswith("text"):
                            label.set("x", f"{hx*17:.5f}")
                            label.set("y", f"{hy*17+2.5:.5f}")
                            label.set("transform", f"translate({ax:.5f} {ay:.5f}) rotate({-delta:.5f})")
                            label.set("text-anchor", "middle")
                elif e.get("data-stage10f-armour") == name:
                    bx, by = centre(bounds["badge"])
                    dx, dy = BADGE_OFFSETS[name]
                    tx, ty = cx+dx, cy+dy
                    prefix(e, f"translate({tx-bx:.5f} {ty-by:.5f})")
            group.set("data-stage10g-heading", str(heading))
            # Leave enough room for the aft arc and its number on the page.
            if heading == 90:
                prefix(group, "translate(0 -12)")
    # Fit remaining outlines to the existing damage grids.
    fixed = ["shield-generator", *[f"deflector.{i}" for i in range(1,5)],
             "thruster.1", "thruster.3", *[f"warp-engine.{i}" for i in range(1,5)]]
    for name in fixed:
        body, cells = BOUNDS[name]["body"], BOUNDS[name]["cells"]
        bx, by = centre(body)
        cx, cy = centre(cells)
        if name.startswith("warp-engine."):
            sx, sy = (cells[2]+5)/body[2], 1
            cy = by
        else:
            padding = 10 if name.startswith("deflector.") else 8
            sx, sy = (cells[2]+padding)/body[2], (cells[3]+padding)/body[3]
        transform = f"translate({cx:.5f} {cy:.5f}) scale({sx:.7f} {sy:.7f}) translate({-bx:.5f} {-by:.5f})"
        paths = root.xpath('//*[@data-scs-vector=$v and @data-layer="body"]', v=name)
        paths = [p for p in paths if visible(p)]
        if not paths:
            raise ValueError("Missing body: " + name)
        for p in paths:
            prefix(p, transform)
            p.set("data-stage10g-fit", name)
    root.set("data-stage10g-layout", "facing-and-fitted-outlines")
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("source")
    p.add_argument("output")
    args = p.parse_args()
    run(args.source, args.output)
