"""Stage 10.3G.2–3: position sheet artwork and fit compact outlines to their cells.

Requires lxml. Run with the Stage 10.3G layout SVG as input and an output path.
The measured bounds are in the original 612 × 792 SVG page coordinates.
Only artwork transforms change. Cell identities, arc definitions and text remain intact.
"""
import argparse
import hashlib
from lxml import etree as ET

SOURCE_SHA256 = "fb86651bed5a590a9ef495de926051f7129a953748cd320720a7432e75ac36be"
BOUNDS = {
    'photon_forward': {'body': [306.197, 137.133, 23.6054, 56.6445], 'cells': [311.25, 161.499, 13.5, 27.001]},
    'photon_aft': {'body': [306.197, 711.222, 23.6055, 56.6445], 'cells': [311.25, 716.499, 13.5, 27.002]},
    'phaser_0': {'body': [208.476, 157.293, 23.6328, 49.707], 'cells': [213.251, 181.875, 13.498, 20.25]},
    'phaser_1': {'body': [258.476, 148.293, 23.6328, 49.707], 'cells': [263.251, 172.875, 13.498, 20.25]},
    'phaser_2': {'body': [353.476, 148.293, 23.6328, 49.7071], 'cells': [358.251, 172.875, 13.498, 20.25]},
    'phaser_3': {'body': [403.476, 157.293, 23.6328, 49.7071], 'cells': [408.251, 181.875, 13.498, 20.25]},
    'phaser_4': {'body': [193.476, 695.293, 23.6328, 49.707], 'cells': [198.251, 719.875, 13.498, 20.25]},
    'phaser_5': {'body': [238.476, 695.293, 23.6328, 49.707], 'cells': [243.251, 719.875, 13.498, 20.25]},
    'phaser_6': {'body': [373.476, 695.293, 23.6328, 49.7071], 'cells': [378.251, 719.875, 13.498, 20.25]},
    'phaser_7': {'body': [418.476, 695.293, 23.6328, 49.7071], 'cells': [423.251, 719.875, 13.498, 20.25]},
    'interceptor_0': {'cells': [165.25, 212.25, 13.5, 13.5]},
    'interceptor_1': {'cells': [455.25, 212.25, 13.5, 13.5]},
    'interceptor_2': {'cells': [185.25, 258.25, 13.5, 13.5]},
    'interceptor_3': {'cells': [435.25, 258.25, 13.5, 13.5]},
    'interceptor_4': {'cells': [153.25, 723.25, 13.5, 13.5]},
    'interceptor_5': {'cells': [468.25, 723.25, 13.5, 13.5]},
    'interceptor_6': {'cells': [148.25, 323.25, 13.5, 13.5]},
    'interceptor_7': {'cells': [148.25, 378.25, 13.5, 13.5]},
    'interceptor_8': {'cells': [468.25, 323.25, 13.5, 13.5]},
    'interceptor_9': {'cells': [468.25, 378.25, 13.5, 13.5]},
    'heavy_interceptor_0': {'cells': [148.25, 433.25, 13.5, 13.5]},
    'heavy_interceptor_1': {'cells': [513.25, 723.25, 13.5, 13.5]},
    'heavy_interceptor_2': {'cells': [258.25, 293.25, 13.5, 13.5]},
    'heavy_interceptor_3': {'cells': [363.25, 293.25, 13.5, 13.5]},
    'command': {'body': [296.125, 367.808, 24.75, 22.5], 'cells': [302.875, 372.308, 13.5, 13.5]},
    'sensor': {'body': [214.818, 358.168, 40.5009, 48.0568], 'cells': [221.568, 379.168, 20.251, 13.5]},
    'tractor': {'body': [216.11, 464.789, 40.5, 36.0], 'cells': [222.86, 489.539, 27.0, 6.75]},
    'engine': {'body': [211.372, 416.449, 46.4765, 37.3867], 'cells': [221.448, 423.133, 27.0, 27.0]},
    'reactor': {'body': [369.375, 418.159, 47.25, 36.0], 'cells': [376.125, 428.284, 33.75, 20.25]},
    'hangar': {'body': [376.188, 470.125, 33.3984, 29.8457], 'cells': [382.435, 475.109, 20.25, 13.5]},
}

def centre(box):
    x, y, w, h = box
    return x + w / 2, y + h / 2

def translate(element, dx, dy):
    old = element.get("transform", "")
    element.set("transform", f"translate({dx:.5f} {dy:.5f}) {old}".strip())

def run(source, output):
    raw = open(source, "rb").read()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA256:
        raise ValueError("Review bounds before using a different source revision")
    root = ET.fromstring(raw)
    targets = {}
    # Forward mounts follow the front curve of the Federation silhouette.
    import math
    forward = ["interceptor_0", "phaser_0", "phaser_1", "interceptor_2",
               "photon_forward", "interceptor_3", "phaser_2", "phaser_3", "interceptor_1"]
    for name, angle in zip(forward, [-58, -43, -28, -14, 0, 14, 28, 43, 58]):
        a = math.radians(angle)
        targets[name] = (318 + 157 * math.sin(a), 378 - 157 * math.cos(a))
    targets["interceptor_0"] = (187, 280)
    targets["interceptor_1"] = (449, 280)
    # Aft mounts remain along the lower edge of the sheet.
    aft = ["interceptor_4", "phaser_4", "phaser_5", "photon_aft",
           "phaser_6", "phaser_7", "interceptor_5"]
    for name, x in zip(aft, [160, 210, 260, 318, 376, 426, 476]):
        targets[name] = (x, 738)
    # Primary mounts follow the port and starboard curves.
    for side, names in [
        (-1, ["interceptor_6", "interceptor_7", "heavy_interceptor_0", "heavy_interceptor_2"]),
        (1, ["interceptor_8", "interceptor_9", "heavy_interceptor_1", "heavy_interceptor_3"])
    ]:
        for name, angle in zip(names, [75, 88, 101, 114]):
            a = math.radians(angle)
            targets[name] = (318 + side * 157 * math.sin(a), 378 - 157 * math.cos(a))
    for name, (tx, ty) in targets.items():
        groups = root.xpath('//*[@data-stage10g-position=$v or @data-stage10e-provisional-mount=$v]', v=name)
        if not groups:
            raise ValueError(f"Expected one mount group for {name}, found {len(groups)}")
        x, y = centre(BOUNDS[name]["cells"])
        for group in groups:
            translate(group, tx - x, ty - y)
            group.set("data-stage10g-positioned", name)
    # Fit compact body outlines around the existing cells. The cells themselves
    # keep their original size and position, including the 2 × 2 command track.
    for name in ["command", "sensor", "tractor", "engine", "reactor", "hangar"]:
        body = BOUNDS[name]["body"]
        cells = BOUNDS[name]["cells"]
        bx, by = centre(body)
        cx, cy = centre(cells)
        sx = (cells[2] + 4) / body[2]
        sy = (cells[3] + 4) / body[3]
        transform = f"translate({cx:.5f} {cy:.5f}) scale({sx:.7f} {sy:.7f}) translate({-bx:.5f} {-by:.5f})"
        paths = root.xpath('//*[@data-scs-vector=$v and @data-layer="body"]', v=name)
        for path in paths:
            path.set("transform", transform + " " + path.get("transform", ""))
            path.set("data-stage10g-outline", name)
    # Move the command armour badge beside its resized outline.
    badges = root.xpath('//*[@data-stage10f-armour="command"]')
    if len(badges) != 1:
        raise ValueError("Missing command armour badge")
    translate(badges[0], 15.5, -29.0)
    root.set("data-stage10g-layout", "positioned-outlines")
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("output")
    args = parser.parse_args()
    run(args.source, args.output)
