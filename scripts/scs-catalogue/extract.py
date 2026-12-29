"""Extract source artwork into standalone, editable SCS fragments. Requires Inkscape."""
import hashlib
import json
import pathlib
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/scs-catalogue"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
S = "{" + SVG + "}"
BATTLE = "public/images/raider-battlewagon-v3-2e-sf-live.svg"
CONF = "public/images/confederation-constellation-live.svg"
SOURCE_HASHES = {
    BATTLE: "2df57a46c00884a8c1a8fc2328140ff04e00e5f423b56c75a5df32636b7e755f",
    CONF: "127ad0c98be7a3b5a44fff894711e4ef6eaeb43290be8cd70bb6d4b27348f5bf",
}

# Rectangles are in original SVG coordinates. Borders belong to each card.
CARDS = [
    ("medium-laser-cannon", [505.5, 76.8, 596.5, 136.5]),
    ("medium-pulse-cannon", [505.5, 135.4, 596.5, 208.7]),
    ("twin-array", [505.5, 207.4, 596.5, 268.7]),
    ("standard-particle-beam", [505.5, 265.9, 596.5, 325.6]),
]
CONF_CARDS = [
    ("confederation-mk-xviii-phaser", [507.1, 66.3, 595.9, 147.8]),
    ("confederation-mk-viii-interceptor", [507.1, 146.1, 595.9, 227.8]),
    ("confederation-mk-xii-interceptor", [507.1, 226.1, 595.9, 298.8]),
    ("confederation-photon-torpedo", [507.1, 297.1, 595.9, 378.8]),
]
# Inkscape's generated IDs identify groups in the pinned source. Text is checked
# as well so a changed export cannot silently select a different component.
GROUPS = [
    ("forward-structure", "g270", "FORWARD STRUCTURE"),
    ("primary-structure", "g366", "PRIMARY STRUCTURE"),
    ("aft-structure", "g426", "AFT STRUCTURE"),
    ("hangar", "g434", "3"),
    ("sensors", "g442", "SENSORS 9"),
    ("command-control", "g446", "C & C"),
    ("shield-generator", "g471", "SHIELD GEN."),
    ("impulse-engine", "g488", "ENGINE 14"),
    ("jump-engine", "g516", "JUMP ENGINE"),
    ("reactor", "g531", "REACTOR"),
    ("tractor", "g535", "TRACTOR"),
    ("warp-engine", "g581", "WARP 1"),
    ("thruster", "g739", "THRUST 12"),
    ("regenerator", "g778", "REGEN 4"),
    ("em-gravitic-shield", "g771", "EM/G 4"),
    ("phaser-mount", "g849", "PH 1"),
    ("interceptor-mount", "g966", "I 9"),
    ("photon-torpedo-mount", "g1143", "PT 23"),
]

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def normalise(source, directory):
    target = directory / (source.stem + ".svg")
    subprocess.run(["inkscape", str(source), "--export-type=svg",
                    "--export-filename=" + str(target)], check=True, capture_output=True)
    result = subprocess.run(["inkscape", str(target), "--query-all"],
                            check=True, capture_output=True, text=True)
    bounds = {}
    for line in result.stdout.splitlines():
        try:
            key, x, y, w, h = line.split(",")
            bounds[key] = tuple(map(float, (x, y, w, h)))
        except ValueError:
            continue
    return ET.parse(target).getroot(), bounds

def clean(element):
    # Keep SVG, XML and xlink attributes, discard editor metadata.
    for node in element.iter():
        for key in list(node.attrib):
            if key.startswith("{") and not key.startswith((
                "{http://www.w3.org/XML/1998/namespace}",
                "{http://www.w3.org/1999/xlink}")):
                del node.attrib[key]
    return element

def save(name, kind, source, nodes, bounds, entries, parent_attrs=None):
    x, y, w, h = bounds
    root = ET.Element(S + "svg", {"viewBox": f"{x:g} {y:g} {w:g} {h:g}",
                                   "width": f"{w:g}", "height": f"{h:g}"})
    group = ET.SubElement(root, S + "g", parent_attrs or {})
    for node in nodes:
        group.append(clean(node))
    fields = {}
    for node in root.iter(S + "text"):
        content = "".join(node.itertext()).strip()
        if content:
            key = node.get("id")
            if key:
                node.set("data-field", key)
                fields[key] = content
    data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    file = name + ".svg"
    (OUT / file).write_bytes(data)
    entries.append({"id": name, "kind": kind, "file": file, "source": source,
                    "sourceSha256": digest(ROOT / source), "sha256": hashlib.sha256(data).hexdigest(),
                    "viewBox": list(bounds), "fields": fields})

def main():
    for source, expected in SOURCE_HASHES.items():
        if digest(ROOT / source) != expected:
            raise ValueError("Source changed; review extraction coordinates and IDs: " + source)
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        directory = pathlib.Path(tmp)
        root, boxes = normalise(ROOT / BATTLE, directory)
        layer = root.find(S + "g")
        # The source layer has no transform. Fail if that changes.
        if layer is None or layer.get("transform"):
            raise ValueError("Unexpected battlewagon layer")
        import copy
        for name, (x, y, X, Y) in CARDS:
            nodes = []
            for node in layer:
                b = boxes.get(node.get("id"))
                if b and b[0] >= x and b[1] >= y and b[0]+b[2] <= X and b[1]+b[3] <= Y:
                    nodes.append(copy.deepcopy(node))
            text = " ".join("".join(n.itertext()).strip() for n in nodes if n.tag == S+"text")
            if "Fire Control:" not in text or "Rate of Fire:" not in text:
                raise ValueError("Incomplete card " + name)
            save(name, "weapon-card", BATTLE, nodes, [x,y,round(X-x,4),round(Y-y,4)], entries)
        root, boxes = normalise(ROOT / CONF, directory)
        for name, (x, y, X, Y) in CONF_CARDS:
            nodes = []
            for node in root:
                b = boxes.get(node.get("id"))
                if b and b[0] >= x and b[1] >= y and b[0]+b[2] <= X and b[1]+b[3] <= Y:
                    nodes.append(copy.deepcopy(node))
            text = " ".join("".join(n.itertext()).strip() for n in nodes)
            if "Fire Control:" not in text or "Damage:" not in text:
                raise ValueError("Incomplete card " + name)
            if name == "confederation-mk-xviii-phaser":
                # The first card shares its source frame with the heading.
                # Copy the adjacent original frame and resize its height.
                frame = copy.deepcopy(next(n for n in root if n.get("id") == "rect1255"))
                frame.set("id", "phaser-card-frame")
                frame.set("y", "67")
                frame.set("height", "80")
                nodes.insert(0, frame)
            save(name, "weapon-card", CONF, nodes, [x,y,round(X-x,4),round(Y-y,4)], entries)
        for name, group_id, label in GROUPS:
            node = next((n for n in root if n.get("id") == group_id), None)
            if node is None or label not in " ".join("".join(node.itertext()).split()):
                raise ValueError("Unexpected source group " + name)
            b = boxes[group_id]
            save(name, "ship-component", CONF, [copy.deepcopy(node)], list(b), entries)
    (OUT / "catalogue.json").write_text(json.dumps({"version":1,"entries":entries},indent=2)+"\n")

if __name__ == "__main__":
    main()
