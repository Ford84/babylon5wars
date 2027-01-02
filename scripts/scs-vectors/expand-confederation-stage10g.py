"""Expand Stage 10.3G component artwork in page coordinates.

The reviewed damage grids retain their cell sizes and IDs. Warp grids move
with the extended nacelles; all other grids remain fixed.
Requires lxml.
"""
import argparse
import hashlib
import re
from pathlib import Path
from lxml import etree as ET

SOURCE_SHA256 = "eafb26b091b2a7256cd6920303843969cd529ae889fbede82934f6837fdb07ac"

# Page-space outline bounds measured in Chromium, followed by expansion
# amounts on the left, top, right and bottom.
OUTLINES = {
    "sensor": ((219.57, 368.70, 243.82, 394.60), (3, 4, 3, 4)),
    "engine": ((219.45, 412.90, 250.45, 452.02), (1.5, 0, 1.5, 1.5)),
    "reactor": ((374.13, 426.28, 411.87, 450.53), (1.5, 1.5, 1.5, 1.5)),
    "hangar": ((380.44, 464.68, 404.69, 490.42), (1.5, 0, 1.5, 1.5)),
    "tractor": ((220.86, 487.54, 251.86, 498.29), (1.5, 1.5, 1.5, 1.5)),
    "shield-generator": ((375.45, 366.37, 410.46, 420.98), (1, 0, 1, 2)),
}

def visible(node):
    return not any(a.get("display") == "none" or "display:none" in a.get("style", "")
                   for a in [node, *node.iterancestors()])

def prefix(node, transform):
    node.set("transform", (transform + " " + node.get("transform", "")).strip())

def expand(root, name, bounds, padding):
    x0, y0, x1, y1 = bounds
    left, top, right, bottom = padding
    sx = (x1 - x0 + left + right) / (x1 - x0)
    sy = (y1 - y0 + top + bottom) / (y1 - y0)
    transform = (f"translate({x0-left:.4f} {y0-top:.4f}) "
                 f"scale({sx:.8f} {sy:.8f}) translate({-x0:.4f} {-y0:.4f})")
    nodes = [e for e in root.xpath('//*[@data-scs-vector=$v and @data-layer="body"]', v=name)
             if visible(e)]
    if not nodes:
        raise ValueError("Missing outline: " + name)
    for node in nodes:
        prefix(node, transform)
        node.set("data-stage10g-expanded", name)

def run(source, output):
    raw = Path(source).read_bytes()
    if hashlib.sha256(raw.rstrip()).hexdigest() != SOURCE_SHA256:
        raise ValueError("Review bounds before using a different source")
    root = ET.fromstring(raw)
    # Centre the single-cell final row under the preceding interceptor row.
    # Both the white fill and the separate outline use the same path data.
    for i in range(10):
        cells = root.xpath('//*[@data-variant-cell=$id]', id=f"interceptor_{i}:3")
        if len(cells) != 1:
            raise ValueError(f"Unexpected interceptor cell: {i}")
        cell = cells[0]
        original = cell.get("d")
        centred = re.sub(r"([MH])([-\d.]+)",
                         lambda m: m[1] + f"{float(m[2]) - 3.375:.4f}", original)
        matching = root.xpath('//*[@data-source-cell=$id and @data-layer="cells"]',
                              id=f"interceptor_{i}:3")
        if len(matching) != 2:
            raise ValueError(f"Unexpected interceptor cell outlines: {i}")
        for n in matching:
            n.set("d", centred)
    for name, (bounds, padding) in OUTLINES.items():
        expand(root, name, bounds, padding)
    for i in range(1, 5):
        name, system = f"warp-engine.{i}", f"warp_{i}"
        # Extend downwards from the fixed nose, retaining the original width.
        top, bottom = 530.90, 654.74
        sy = (bottom - top + 12) / (bottom - top)
        bodies = [e for e in root.xpath('//*[@data-scs-vector=$v and @data-layer="body"]', v=name)
                  if visible(e)]
        cells = root.xpath('//*[@data-variant-cell and starts-with(@data-variant-cell,$v)]', v=system+":")
        badges = [e for e in root.xpath(
            '//*[@data-stage10f-armour=$v or (@data-scs-vector=$v and @data-layer="armour")]', v=name)
                  if visible(e)]
        if not bodies or len(cells) != 45 or not badges:
            raise ValueError("Unexpected nacelle artwork: " + name)
        for node in bodies:
            prefix(node, f"translate(0 {top}) scale(1 {sy:.8f}) translate(0 {-top})")
            node.set("data-stage10g-expanded", name)
        # Move both the white fills and their separate source strokes.
        grid = [e for e in root.xpath('//*[@data-scs-vector=$v and @data-layer="cells"]', v=name)
                if visible(e)]
        if len(grid) != 90:
            raise ValueError("Unexpected nacelle grid: " + name)
        for node in grid:
            prefix(node, "translate(0 10)")
        for node in badges:
            if not any(a in badges for a in node.iterancestors()):
                prefix(node, "translate(0 12)")
    # Keep the sensor armour marker beside the enlarged outline.
    badges = [e for e in root.xpath(
        '//*[@data-stage10f-armour="sensor" or (@data-scs-vector="sensor" and @data-layer="armour")]')
              if visible(e)]
    for node in badges:
        if not any(a in badges for a in node.iterancestors()):
            prefix(node, "translate(4 0)")
    root.set("data-stage10g-expansion", "component-outlines")
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("output")
    args = parser.parse_args()
    run(args.source, args.output)
