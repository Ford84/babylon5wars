"""Migrate an explicitly indexed original diagram into a standard SCS template."""
import argparse
import copy
import hashlib
import importlib.util
import json
import math
import pathlib
import re
import xml.etree.ElementTree as ET

S = "{http://www.w3.org/2000/svg}"


def load_composer():
    spec = importlib.util.spec_from_file_location("scs_composer", pathlib.Path(__file__).with_name("compose.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(node):
    # Canonical XML removes differences in namespace prefixes and attribute order.
    return digest(ET.canonicalize(ET.tostring(node, encoding="unicode")).encode())


def index(root):
    result = {}
    for node in root.iter():
        ident = node.get("id")
        if ident:
            if ident in result:
                raise ValueError("Duplicate SVG ID: " + ident)
            result[ident] = node
    return result


def bounds(value):
    if not isinstance(value, list) or len(value) != 4 or any(
        isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in value
    ) or value[2] <= 0 or value[3] <= 0:
        raise ValueError("Expected finite x, y, width, height")
    return value


def extract(source, spec, catalogue):
    ids = index(source)
    roots = spec.get("diagramRoots")
    if not isinstance(roots, list) or not roots or len(set(roots)) != len(roots):
        raise ValueError("Specify unique diagramRoots")
    parents = {child: parent for parent in source.iter() for child in parent}
    selected = set()
    for ident in roots:
        node = ids.get(ident)
        if node is None or node is source:
            raise ValueError("Missing or invalid diagram root: " + str(ident))
        selected.update(node.iter())
    for ident in roots:
        node = parents.get(ids[ident])
        while node is not None:
            if node.get("id") in roots:
                raise ValueError("Diagram roots must not nest")
            node = parents.get(node)
    components = spec.get("components")
    if not isinstance(components, list) or not components:
        raise ValueError("Provide indexed components")
    records = []
    seen = set()
    for item in components:
        ident = item.get("sourceId")
        if ident in seen or ident not in ids or ids[ident] not in selected:
            raise ValueError("Missing or duplicate source component: " + str(ident))
        seen.add(ident)
        cid = item.get("catalogueId")
        entry = catalogue.get(cid, {})
        if entry.get("kind") != "ship-component":
            raise ValueError("Unresolved catalogue component: " + str(cid))
        record = {"sourceId": ident, "catalogueId": cid, "sha256": fingerprint(ids[ident])}
        for field in ("damageCells", "armour", "weaponOrientations"):
            values = item.get(field, [])
            if not isinstance(values, list) or len(values) != len(set(values)):
                raise ValueError("Invalid " + field)
            for ref in values:
                if ref not in ids or ids[ref] not in set(ids[ident].iter()):
                    raise ValueError("Missing " + field + " ID: " + str(ref))
            record[field] = values
        records.append(record)
    # Detect indexed source components and damage cells omitted from the plan.
    # Untagged legacy artwork requires an explicit source selection.
    for node in source.iter():
        ident = node.get("id")
        if (node.get("data-catalogue-kind") == "ship-component" or
            node.get("data-system-id") or node.get("data-component-id")) and ident not in seen:
            raise ValueError("Unlisted source component: " + str(ident))
    for item in records:
        component = ids[item["sourceId"]]
        cells = {n.get("id") for n in component.iter() if
                 n.get("data-damage-cell") is not None or
                 re.fullmatch(r"scscan[0-9]+", n.get("id", ""))}
        if cells - set(item["damageCells"]):
            raise ValueError("Unlisted damage cells in " + item["sourceId"])
    # Retain ancestor transforms, inherited styles and definitions. All selected
    # artwork stays intact, including unindexed descendants.
    def prune(node):
        if node in selected or node.tag in (S + "defs", S + "style"):
            return copy.deepcopy(node)
        out = ET.Element(node.tag, dict(node.attrib))
        out.text, out.tail = node.text, node.tail
        for child in node:
            kept = prune(child)
            if kept is not None:
                out.append(kept)
        return out if len(out) else None
    diagram = prune(source)
    if diagram is None:
        raise ValueError("Empty diagram")
    src = bounds(spec.get("sourceBounds"))
    dst = bounds(spec.get("targetBounds"))
    if not math.isclose(src[2] / src[3], dst[2] / dst[3], rel_tol=1e-7):
        raise ValueError("Source and target bounds must have the same aspect ratio")
    diagram.set("viewBox", " ".join(map(str, src)))
    for key, val in zip(("x", "y", "width", "height"), dst):
        diagram.set(key, str(val))
    diagram.set("preserveAspectRatio", "xMinYMin meet")
    diagram.set("data-migrated-diagram", "1")
    index(diagram)
    return diagram, records


def migrate(source_path, spec, composer):
    raw = pathlib.Path(source_path).read_bytes()
    source = composer.parse_svg(source_path)
    diagram, records = extract(source, spec, composer.catalogue())
    plan = spec.get("templatePlan")
    if not isinstance(plan, dict) or not plan.get("template"):
        raise ValueError("Provide a templatePlan with a template ID")
    root = composer.compose(plan)
    composer.validate_template_sheet(root)
    # Target bounds must be inside the diagram region of the chosen template.
    manifest = composer.templates_module().manifest(plan["template"])
    region = manifest["regions"].get(spec.get("region", "shipDiagram"))
    if not region or not composer.templates_module().contains(
        bounds(region["bounds"]), bounds(spec["targetBounds"])
    ):
        raise ValueError("Target bounds outside template diagram region")
    collisions = set(index(root)) & set(index(diagram))
    if collisions:
        raise ValueError("Source and template SVG IDs collide: " + ", ".join(sorted(collisions)[:10]))
    metadata = {
        "version": 1, "sourceSha256": digest(raw), "spec": spec,
        "components": records, "diagramSha256": fingerprint(diagram)
    }
    # Keep newly composed placements above the retained source diagram.
    first = next((i for i, n in enumerate(root) if n.get("data-catalogue-id")), len(root))
    root.insert(first, diagram)
    meta = ET.SubElement(root, S + "metadata", {"data-migration-record": "1"})
    meta.text = json.dumps(metadata, sort_keys=True, separators=(",", ":"))
    validate(root, source_path, composer)
    return root


def validate(root, source_path, composer):
    diagrams = [n for n in root.iter() if n.get("data-migrated-diagram") == "1"]
    records = [n for n in root.iter() if n.get("data-migration-record") == "1"]
    if len(diagrams) != 1 or len(records) != 1 or diagrams[0] not in list(root) or records[0] not in list(root):
        raise ValueError("Invalid migration markers")
    record = json.loads(records[0].text or "")
    if record.get("version") != 1 or digest(pathlib.Path(source_path).read_bytes()) != record["sourceSha256"]:
        raise ValueError("Original source digest differs")
    expected, components = extract(composer.parse_svg(source_path), record["spec"], composer.catalogue())
    if components != record["components"] or fingerprint(expected) != record["diagramSha256"] or fingerprint(diagrams[0]) != record["diagramSha256"]:
        raise ValueError("Migrated diagram or component inventory differs from source")
    index(root)
    shell = copy.deepcopy(root)
    for node in list(shell):
        if node.get("data-migrated-diagram") == "1" or node.get("data-migration-record") == "1":
            shell.remove(node)
    composer.validate_template_sheet(shell)
    return {"valid": True, "components": len(components),
            "damageCells": sum(len(c["damageCells"]) for c in components),
            "armour": sum(len(c["armour"]) for c in components),
            "weaponOrientations": sum(len(c["weaponOrientations"]) for c in components)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    inspect = sub.add_parser("inspect")
    inspect.add_argument("source")
    build = sub.add_parser("build")
    build.add_argument("source")
    build.add_argument("spec")
    build.add_argument("output")
    check = sub.add_parser("validate")
    check.add_argument("svg")
    check.add_argument("source")
    args = parser.parse_args()
    composer = load_composer()
    if args.command == "inspect":
        root = composer.parse_svg(args.source)
        index(root)
        print(json.dumps([{"id": n.get("id"), "kind": n.get("data-catalogue-kind"),
                           "systemId": n.get("data-system-id"), "componentId": n.get("data-component-id")}
                          for n in root.iter() if n.get("data-catalogue-kind") == "ship-component"
                          or n.get("data-system-id") or n.get("data-component-id")], indent=2))
    elif args.command == "build":
        root = migrate(args.source, json.loads(pathlib.Path(args.spec).read_text()), composer)
        composer.write_new(args.output, root)
    else:
        print(json.dumps(validate(composer.parse_svg(args.svg), args.source, composer), indent=2))


if __name__ == "__main__":
    main()
