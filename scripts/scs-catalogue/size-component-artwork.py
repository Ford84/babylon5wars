"""Fit shared vector artwork into an explicit import size, preserving aspect ratio."""
import copy
import math
import xml.etree.ElementTree as ET

S = "{http://www.w3.org/2000/svg}"


def size_artwork(svg, size):
    if not isinstance(size, dict) or set(size) != {"width", "height"}:
        raise ValueError("Artwork size requires width and height")
    w, h = size["width"], size["height"]
    for value in (w, h):
        if type(value) not in (int, float) or not math.isfinite(value) or value <= 0:
            raise ValueError("Artwork dimensions must be finite and positive")
    x, y, sw, sh = map(float, svg.attrib["viewBox"].split())
    if sw <= 0 or sh <= 0:
        raise ValueError("Invalid artwork viewBox")
    scale = min(w / sw, h / sh)
    cx, cy = x + sw / 2, y + sh / 2
    result = copy.deepcopy(svg)
    children = list(result)
    for child in children:
        result.remove(child)
    for child in children:
        if child.tag == S + "defs":
            result.append(child)
    group = ET.SubElement(result, S + "g", {
        "transform": f"translate({cx} {cy}) scale({scale}) translate({-cx} {-cy})",
        "data-component-artwork-size": "1",
    })
    for child in children:
        if child.tag != S + "defs":
            group.append(child)
    result.set("viewBox", f"{cx-w/2} {cy-h/2} {w} {h}")
    result.set("width", str(w))
    result.set("height", str(h))
    return result
