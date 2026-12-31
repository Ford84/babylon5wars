"""Size one vector hangar icon from the launch rate supplied by an importer."""
import argparse
import copy
import math
import xml.etree.ElementTree as ET

S = "{http://www.w3.org/2000/svg}"


def size_hangar(svg, launch_rate, reference_rate):
    """Scale horizontally about the centre. Rates must describe the same icon."""
    for value in (launch_rate, reference_rate):
        if type(value) not in (int, float) or not math.isfinite(value) or value <= 0:
            raise ValueError("Launch rates must be finite and positive")
    x, y, w, h = map(float, svg.attrib["viewBox"].split())
    if w <= 0 or h <= 0:
        raise ValueError("Invalid icon viewBox")
    scale = launch_rate / reference_rate
    result = copy.deepcopy(svg)
    children = list(result)
    for child in children:
        result.remove(child)
    # Keep definitions outside the transformed artwork.
    for child in children:
        if child.tag == S + "defs":
            result.append(child)
    centre = x + w / 2
    group = ET.SubElement(result, S + "g", {
        "transform": f"translate({centre} 0) scale({scale} 1) translate({-centre} 0)",
        "data-hangar-launch-rate": str(launch_rate),
        "data-hangar-reference-rate": str(reference_rate),
    })
    for child in children:
        if child.tag != S + "defs":
            group.append(child)
    new_width = w * scale
    result.set("viewBox", f"{centre-new_width/2} {y} {new_width} {h}")
    result.set("width", str(new_width))
    result.set("height", str(h))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("output")
    parser.add_argument("--launch-rate", type=float, required=True)
    parser.add_argument("--reference-rate", type=float, required=True)
    args = parser.parse_args()
    ET.register_namespace("", S[1:-1])
    ET.ElementTree(size_hangar(ET.parse(args.source).getroot(), args.launch_rate,
                               args.reference_rate)).write(args.output, encoding="utf-8", xml_declaration=True)
