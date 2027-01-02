"""Lossless compact SCS system metadata and opt-in damage-grid rendering."""
import copy
import json
from functools import lru_cache
import math
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
S = "{http://www.w3.org/2000/svg}"
RESERVED = {"id", "kind", "section", "armour", "boxes", "rows", "damageBoxes", "typeId", "grid"}


@lru_cache(maxsize=1)
def types():
    return json.loads((ROOT / "assets/scs-catalogue/component-type-definitions.json").read_text())["definitions"]


def text(value, name):
    if not isinstance(value, str) or not value or any(ord(c) < 32 for c in value):
        raise ValueError("Invalid " + name)
    return value


def number(value, name, positive=False, quantized=False):
    if (type(value) not in (int, float) or not math.isfinite(value) or abs(value) > 1000000
            or (positive and value <= 0) or (quantized and abs(value*1000000-round(value*1000000)) > 1e-7)):
        raise ValueError("Invalid " + name)
    return value


def pair(value, name, positive=False):
    if not isinstance(value, list) or len(value) != 2:
        raise ValueError("Invalid " + name)
    return [number(n, name, positive, True) for n in value]


def grid_cells(ident, grid):
    text(ident, "system ID")
    if not isinstance(grid, dict) or set(grid)-{"rows", "origin", "size", "gap", "ids", "rects", "cellProperties"}:
        raise ValueError("Invalid grid")
    rows = grid.get("rows")
    if (not isinstance(rows, list) or not rows or any(type(n) is not int or n < 1 for n in rows)
            or sum(rows) > 4096):
        raise ValueError("Invalid grid rows")
    count = sum(rows)
    ids = grid.get("ids", [ident+":"+str(i+1) for i in range(count)])
    if not isinstance(ids, list) or len(ids) != count or len(set(map(str, ids))) != count:
        raise ValueError("Invalid grid IDs")
    ids = [text(i, "damage ID") for i in ids]
    if "rects" in grid:
        if set(grid)-{"rows", "ids", "rects", "cellProperties"}:
            raise ValueError("Explicit rectangles cannot be combined with grid dimensions")
        rects = grid["rects"]
        if not isinstance(rects, list) or len(rects) != count:
            raise ValueError("Invalid grid rectangles")
        for r in rects:
            if not isinstance(r, list) or len(r) != 4:
                raise ValueError("Invalid damage rectangle")
            for v in r: number(v, "damage rectangle")
            if r[2] <= r[0] or r[3] <= r[1]:
                raise ValueError("Invalid damage rectangle dimensions")
    else:
        x, y = pair(grid.get("origin"), "grid origin")
        w, h = pair(grid.get("size", [6.75, 6.75]), "cell size", True)
        gx, gy = pair(grid.get("gap", [0, 0]), "cell gap")
        if gx < 0 or gy < 0:
            raise ValueError("Negative cell gap")
        rects = []
        widest = max(rows)*w+(max(rows)-1)*gx
        for row, n in enumerate(rows):
            left = x+(widest-(n*w+(n-1)*gx))/2
            for col in range(n):
                a, b = left+col*(w+gx), y+row*(h+gy)
                rects.append([round(v, 6) for v in (a, b, a+w, b+h)])
    extras = grid.get("cellProperties", {})
    if not isinstance(extras, dict): raise ValueError("Invalid cell properties")
    for index, props in extras.items():
        if (not isinstance(index, str) or not index.isascii() or not index.isdigit()
                or str(int(index)) != index or int(index) >= count
                or not isinstance(props, dict) or set(props) & {"id", "rect"}):
            raise ValueError("Invalid cell properties")
    return [{"id": i, "rect": r, **copy.deepcopy(extras.get(str(n), {}))}
            for n, (i, r) in enumerate(zip(ids, rects))]


def expand_system(item, definitions=None):
    definitions = types() if definitions is None else definitions
    if not isinstance(item, dict) or set(item)-{"id", "typeId", "section", "armour", "grid", "properties"}:
        raise ValueError("Invalid compact system")
    ident = text(item.get("id"), "system ID")
    type_id = text(item.get("typeId"), "type ID")
    if type_id not in definitions:
        raise ValueError("Unknown component type: " + type_id)
    d = definitions[type_id]
    section = text(item.get("section"), "section")
    armour = item.get("armour")
    if type(armour) is not int or armour < 0:
        raise ValueError("Invalid armour")
    props = item.get("properties", {})
    if not isinstance(props, dict) or set(props) & RESERVED:
        raise ValueError("Invalid system properties")
    cells = grid_cells(ident, item.get("grid"))
    result = {**copy.deepcopy(props), "id": ident, "kind": d["family"], "section": section,
              "armour": armour, "boxes": len(cells), "rows": list(item["grid"]["rows"]),
              "damageBoxes": cells}
    if d.get("weaponRecordId"):
        if result.get("weaponCardId", d["weaponRecordId"]) != d["weaponRecordId"]:
            raise ValueError("Weapon card differs from component type")
        result["weaponCardId"] = d["weaponRecordId"]
    return result


def expand_systems(items, definitions=None):
    if not isinstance(items, list) or not items:
        raise ValueError("Compact systems must be a nonempty list")
    definitions = types() if definitions is None else definitions
    result, systems, cells = [], set(), set()
    for item in items:
        system = expand_system(item, definitions)
        ids = {c["id"] for c in system["damageBoxes"]}
        if system["id"] in systems or cells & ids:
            raise ValueError("Duplicate system or damage ID: " + system["id"])
        systems.add(system["id"])
        cells.update(ids)
        result.append(system)
    return result


def expand_record(record):
    if not isinstance(record, dict) or not isinstance(record.get("scs"), dict):
        return record
    scs = record["scs"]
    if "compactSystems" not in scs:
        return record
    if "systems" in scs:
        raise ValueError("Choose systems or compactSystems")
    return {**record, "scs": {**{k:v for k,v in scs.items() if k != "compactSystems"},
                               "systems": expand_systems(scs["compactSystems"])}}


def compact_system(system, definitions=None):
    definitions = types() if definitions is None else definitions
    ident = text(system.get("id"), "system ID")
    kind = text(system.get("kind"), "system kind")
    type_id = "weapon:"+text(system.get("weaponCardId"), "weapon card ID") if kind == "weapon" else kind
    if type_id not in definitions or definitions[type_id]["family"] != kind:
        raise ValueError("Unknown system type: " + type_id)
    cells = system.get("damageBoxes")
    if not isinstance(cells, list) or not cells or system.get("boxes") != len(cells):
        raise ValueError("Invalid source damage boxes")
    ids = [c["id"] for c in cells]
    rects = [c["rect"] for c in cells]
    rows = system.get("rows")
    if rows is None:
        rows, last_y = [], None
        for r in rects:
            if r[1] != last_y:
                rows.append(0)
                last_y = r[1]
            rows[-1] += 1
    grid = {"rows": rows}
    extras = {str(i): {k:copy.deepcopy(v) for k,v in cell.items() if k not in {"id","rect"}}
              for i,cell in enumerate(cells) if set(cell)-{"id","rect"}}
    if extras: grid["cellProperties"] = extras
    if ids != [ident+":"+str(i+1) for i in range(len(ids))]:
        grid["ids"] = ids
    x, y = min(r[0] for r in rects), min(r[1] for r in rects)
    w, h = rects[0][2]-rects[0][0], rects[0][3]-rects[0][1]
    regular = {**grid, "origin": [x,y]}
    size = [round(w, 6), round(h, 6)]
    if size != [6.75, 6.75]: regular["size"] = size
    offset = 0
    gx = gy = None
    for n in rows:
        if n > 1 and gx is None: gx = round(rects[offset+1][0]-rects[offset][0]-w, 6)
        offset += n
    # Row starts are computed by position, including repeated row lengths.
    if len(rows) > 1: gy = round(rects[rows[0]][1]-rects[0][1]-h, 6)
    if gx or gy: regular["gap"] = [gx or 0, gy or 0]
    try:
        if grid_cells(ident, regular) == cells:
            grid = regular
        else:
            grid["rects"] = rects
    except ValueError:
        grid["rects"] = rects
    item = {"id": ident, "typeId": type_id, "section": system["section"], "armour": system["armour"], "grid": grid}
    props = {k:copy.deepcopy(v) for k,v in system.items() if k not in RESERVED
             and not (kind == "weapon" and k == "weaponCardId")}
    if props: item["properties"] = props
    expanded = expand_system(item, definitions)
    if any(expanded.get(k) != v for k,v in system.items() if k not in {"kind", "rows"}):
        raise ValueError("Source system cannot be compacted without loss: " + ident)
    if "rows" in system and expanded["rows"] != system["rows"]:
        raise ValueError("Source rows differ: " + ident)
    return item


def bounds(cells):
    rs = [c["rect"] for c in cells]
    x, y = min(r[0] for r in rs), min(r[1] for r in rs)
    return [x, y, max(r[2] for r in rs)-x, max(r[3] for r in rs)-y]


def render_grid(item):
    system = expand_system(item)
    group = ET.Element(S+"g", {"data-compact-grid": system["id"], "data-type-id": item["typeId"]})
    meta = ET.SubElement(group, S+"metadata", {"data-compact-grid-spec": "1"})
    meta.text = json.dumps(item, sort_keys=True, separators=(",", ":"))
    edges = set()
    cells = ET.SubElement(group, S+"g", {"fill": "none", "stroke": "none"})
    fmt = lambda n: str(n)
    for cell in system["damageBoxes"]:
        x,y,X,Y = cell["rect"]
        corners = [(x,y),(X,y),(X,Y),(x,Y)]
        for a,b in zip(corners, corners[1:]+corners[:1]):
            edges.add(tuple(sorted((a,b))))
        ET.SubElement(cells, S+"rect", {"data-damage-cell": cell["id"], "x": fmt(x), "y": fmt(y),
                                       "width": fmt(X-x), "height": fmt(Y-y)})
    path = " ".join("M"+fmt(a[0])+" "+fmt(a[1])+" L"+fmt(b[0])+" "+fmt(b[1]) for a,b in sorted(edges))
    ET.SubElement(group, S+"path", {"data-compact-grid-lines": "1", "d": path, "fill": "none",
                                    "stroke": "#231f20", "stroke-width": "0.75"})
    return group


def validate_grids(root, regions, blocked, contains, overlaps):
    groups = [n for n in root.iter() if n.get("data-compact-grid") is not None]
    version = root.get("data-compact-grid-version")
    if version not in (None, "1") or bool(groups) != (version == "1"):
        raise ValueError("Invalid compact grid version")
    plans = [n for n in root if n.get("data-compact-grid-plan") == "1"]
    if len(plans) != (1 if groups else 0):
        raise ValueError("Missing compact grid plan")
    specs = json.loads(plans[0].text or "null") if plans else []
    if not isinstance(specs, list) or len(specs) != len(groups):
        raise ValueError("Compact grid plan differs")
    ids, systems, boxes = set(), set(), []
    for group, planned in zip(groups, specs):
        meta = [n for n in group if n.get("data-compact-grid-spec") == "1"]
        if len(meta) != 1: raise ValueError("Missing compact grid specification")
        spec = json.loads(meta[0].text or "")
        if spec != planned: raise ValueError("Compact grid plan differs")
        region = spec.get("region", "shipDiagram")
        item = {k:v for k,v in spec.items() if k != "region"}
        system = expand_system(item)
        if system["id"] in systems: raise ValueError("Duplicate compact system ID")
        systems.add(system["id"])
        current = {c["id"] for c in system["damageBoxes"]}
        if current & ids: raise ValueError("Duplicate compact damage ID")
        ids.update(current)
        box = bounds(system["damageBoxes"])
        if region not in ("shipDiagram", "upperDiagram") or region not in regions or not contains(regions[region]["bounds"], box):
            raise ValueError("Compact grid outside diagram region")
        if any(overlaps(box, b) for b in list(blocked)+boxes):
            raise ValueError("Compact grid overlaps reserved content")
        boxes.append(box)
        expected = render_grid(item)
        # Store the region outside the generated group so it is also checked.
        expected[0].text = json.dumps(spec, sort_keys=True, separators=(",", ":"))
        if ET.tostring(group) != ET.tostring(expected):
            raise ValueError("Compact grid differs from its specification")
    return boxes


def add_grids(root, specs, regions, blocked, contains, overlaps):
    if not isinstance(specs, list) or not specs:
        raise ValueError("Compact grids must be a nonempty list")
    root.set("data-compact-grid-version", "1")
    meta = ET.SubElement(root, S+"metadata", {"data-compact-grid-plan": "1"})
    meta.text = json.dumps(specs, sort_keys=True, separators=(",", ":"))
    for spec in specs:
        if not isinstance(spec, dict): raise ValueError("Invalid compact grid")
        item = {k:v for k,v in spec.items() if k != "region"}
        group = render_grid(item)
        group[0].text = json.dumps(spec, sort_keys=True, separators=(",", ":"))
        root.append(group)
    return validate_grids(root, regions, blocked, contains, overlaps)


def compact_record(record):
    if not isinstance(record, dict) or not isinstance(record.get("scs"), dict):
        raise ValueError("Expected a hull record with scs")
    scs = record["scs"]
    if "compactSystems" in scs or not isinstance(scs.get("systems"), list) or not scs["systems"]:
        raise ValueError("Expected expanded SCS systems")
    compact = [compact_system(s) for s in scs["systems"]]
    expand_systems(compact)
    return {**record, "scs": {**{k:v for k,v in scs.items() if k != "systems"}, "compactSystems": compact}}
