"""Inventory indexed SCS components without changing any sheet or ship record."""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CAT = ROOT / "assets/scs-catalogue"


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def expand(elements):
    """Expand the catalogue's inclusive scscan ranges for selection comparison."""
    result = set()
    for item in elements:
        match = re.fullmatch(r"(scscan)(\d+)\.\.(\d+)", item)
        if match:
            start, end = int(match[2]), int(match[3])
            if end < start or end - start > 100000:
                raise ValueError("Invalid source element range: " + item)
            result.update(match[1] + str(i) for i in range(start, end + 1))
        else:
            result.add(item)
    return result


def same_selection(entry, selection):
    a, b = entry.get("viewBox"), selection.get("viewBox")
    return (entry.get("source") == selection.get("source") and
            isinstance(a, list) and isinstance(b, list) and len(a) == len(b) == 4 and
            all(abs(x-y) < 1e-6 for x, y in zip(a, b)) and
            expand(entry.get("elements", [])) == expand(selection.get("elements", [])) and
            bool(entry.get("clip", False)) == bool(selection.get("clip", False)))


def links_for(shared, proposals):
    links = dict(proposals["instanceToSystem"])
    links.update(shared["overrides"])
    for alias, original in shared["legacyAliases"].items():
        links[alias] = links[original]
    return links


def registered_target(entry, registry):
    hull = registry.get(entry.get("hull"))
    if not hull:
        return None, ["registered-hull-missing"]
    systems = {s["id"]: s for s in hull.get("systems", [])}
    system = systems.get(entry.get("system"))
    if not system:
        return None, ["registered-system-missing"]
    flags = []
    if system.get("kind") != entry.get("systemKind"):
        flags.append("registered-kind-mismatch")
    mount = None
    if entry.get("systemKind") == "weapon":
        mount = next((m for m in hull.get("weaponMounts", []) if m["id"] == system["id"]), None)
        if not mount:
            flags.append("registered-mount-missing")
        elif mount.get("weaponId") != entry.get("weaponId"):
            flags.append("registered-weapon-mismatch")
        if not mount or not (mount.get("arc") or {}).get("verified"):
            flags.append("weapon-arc-unverified")
    boxes = system.get("damageBoxes")
    ids = [b.get("id") for b in boxes] if isinstance(boxes, list) else None
    if ids is None or any(not isinstance(i, str) or not i for i in ids):
        flags.append("damage-ids-unavailable")
    elif len(set(ids)) != len(ids):
        flags.append("duplicate-damage-ids")
    if system.get("armour") is None and (not mount or mount.get("armour") is None):
        flags.append("armour-unavailable")
    target = {"hull": entry["hull"], "system": system["id"],
              "kind": system.get("kind"), "section": system.get("section"),
              "armour": system.get("armour"), "boxes": system.get("boxes"),
              "damageBoxes": boxes, "facing": system.get("facing"),
              "orientation": system.get("orientation"), "mount": mount,
              "source": hull.get("source")}
    return target, flags


def inventory(index, curated, shared, proposals, registry):
    links = links_for(shared, proposals)
    systems = shared["systems"]
    entries = [e for e in index["entries"] + curated["entries"] if e["kind"] == "ship-component"]
    if len({e["id"] for e in entries}) != len(entries):
        raise ValueError("Duplicate component ID")
    rejected = {}
    for key, record in systems.items():
        proof = record.get("rejectedGrid")
        if proof:
            rejected[proof["sourceComponentId"]] = key
    for entry in sorted(entries, key=lambda e: (e.get("source", ""), e["id"])):
        key = links.get(entry["id"])
        record = systems.get(key)
        flags = []
        if not record:
            flags.append("shared-link-missing")
        proof = record.get("gridReview", {}) if record else {}
        reference = None
        if record:
            reference = {"id": key, "status": proof.get("status"),
                         "source": record["component"]["source"],
                         "sourceComponentId": record.get("sourceComponentId"),
                         "cells": proof.get("cells"), "sheet": proof.get("sheet"),
                         "pdfSha256": proof.get("pdfSha256"), "page": proof.get("page")}
        # An installation link alone is never proof of the indexed artwork.
        original = bool(record and proof.get("status") == "verified" and
                        record.get("sourceComponentId") == entry["id"] and
                        record["component"]["source"] == entry.get("source"))
        selection_matches = same_selection(entry, record["component"]) if original else None
        if original and not selection_matches:
            flags.append("indexed-selection-differs-from-reviewed-crop")
        if record and record.get("rejectedGrid", {}).get("selection", {}).get("source") == entry.get("source"):
            flags.append("source-sheet-has-rejected-grid")
        if entry["id"] in rejected:
            classification = "reconstructed"
            flags.append("recorded-reconstructed-grid")
        elif original:
            classification = "original"
        else:
            classification = "unverified"
            flags.append("indexed-grid-unverified")
        if record and proof.get("status") != "verified":
            flags.append("shared-reference-held")
        if record and proof.get("status") == "verified" and not original:
            flags.append("shared-reference-only")
        # Match aliases only to find evidence, never to transfer grid approval.
        alias = shared["legacyAliases"].get(entry["id"])
        if alias:
            flags.append("legacy-alias")
        target, target_flags = registered_target(entry, registry)
        flags.extend(target_flags)
        if target and type(target.get("boxes")) is int:
            if isinstance(target.get("damageBoxes"), list) and len(target["damageBoxes"]) != target["boxes"]:
                flags.append("registered-cell-count-mismatch")
            if reference and proof.get("status") == "verified" and type(proof.get("cells")) is int:
                if target["boxes"] != proof["cells"]:
                    flags.append("shared-reference-capacity-mismatch")
        yield {"id": entry["id"], "source": entry.get("source"), "hull": entry.get("hull"),
               "system": entry.get("system"), "kind": entry.get("systemKind"),
               "weaponId": entry.get("weaponId"), "viewBox": entry.get("viewBox"),
               "indexStatus": entry.get("status"), "classification": classification,
               "indexedSelectionMatchesReview": selection_matches,
               "reviewedSelection": record["component"] if original else None,
               "reference": reference, "registered": target, "flags": sorted(set(flags))}


def inspect_svg(path):
    """Inspect an additional sheet's explicit annotations without inferring grid cells."""
    root = ET.parse(path).getroot()
    components, armour = [], []
    nodes = list(root.iter())
    has_catalogue_groups = any(n.get("data-catalogue-id") for n in nodes)
    for node in nodes:
        attrs = node.attrib
        if any(k.startswith("data-armour-") for k in attrs):
            armour.append({k: v for k, v in attrs.items() if k.startswith("data-armour-")})
        if not (attrs.get("data-catalogue-id") or
                (not has_catalogue_groups and attrs.get("data-generated-component-geometry"))):
            continue
        descendants = list(node.iter())
        generated = (attrs.get("data-component-geometry") is not None or
                     attrs.get("data-hull-structure") is not None or
                     any("data-generated-component-geometry" in n.attrib for n in descendants))
        cells = [n.get("data-damage-cell") or n.get("data-damage-box-id") for n in descendants
                 if "data-damage-cell" in n.attrib or "data-damage-box-id" in n.attrib]
        details = [{k: v for k, v in n.attrib.items()
                    if k.startswith(("data-arc-", "data-weapon-", "data-mount-"))}
                   for n in descendants if any(k.startswith(("data-arc-", "data-weapon-", "data-mount-"))
                                               for k in n.attrib)]
        components.append({"id": attrs.get("data-catalogue-id"),
                           "classification": "reconstructed" if generated else "unverified",
                           "damageCellIds": cells or None, "weaponAnnotations": details})
    return {"source": str(path), "sha256": digest(path), "components": components,
            "armourAnnotations": armour,
            "notes": [] if components else ["No component annotations found; manual inspection required."]}


def verify_digest_evidence(path, sources):
    """Check supplied source hashes against the index without claiming a local rehash."""
    evidence = json.loads(path.read_text())
    if not isinstance(evidence, dict):
        raise ValueError("Source digest evidence must be an object")
    if evidence.keys() != sources.keys():
        raise ValueError("Source digest evidence must cover exactly the indexed sources")
    for name, expected in sources.items():
        if evidence[name] != expected:
            raise ValueError("Source digest evidence mismatch: " + name)
    return {"sha256": digest(path), "matchedSources": len(evidence), "method": "supplied-digest-list"}


def write_reports(records, index, inputs, output, revision=None, verified=False, extra=(), evidence=None):
    output.mkdir(parents=True, exist_ok=True)
    counts, flags, sheets = Counter(), Counter(), defaultdict(lambda: {"classifications": Counter(), "flags": Counter()})
    with (output / "components.jsonl.gz").open("wb") as raw:
        with gzip.GzipFile(fileobj=raw, filename="", mode="wb", mtime=0) as compressed:
            for row in records:
                compressed.write((json.dumps(row, sort_keys=True, separators=(",", ":"), ensure_ascii=False) + "\n").encode())
                counts[row["classification"]] += 1
                flags.update(row["flags"])
                sheet = sheets[row.get("source") or "(unknown)"]
                sheet["classifications"][row["classification"]] += 1
                sheet["flags"].update(row["flags"])
    summary = {"version": 1, "baselineRevision": revision, "inputSha256": inputs,
               "sourceBytesVerified": verified, "sourceDigestEvidence": evidence, "componentCount": sum(counts.values()),
               "classifications": dict(counts), "flags": dict(flags),
               "indexedSourceCount": len(index["sources"]),
               "sheets": [{"source": path, "sourceSha256": index["sources"].get(path),
                           "classifications": dict(data["classifications"]), "flags": dict(data["flags"])}
                          for path, data in sorted(sheets.items())],
               "additionalSheets": list(extra)}
    (output / "summary.json").write_text(json.dumps(summary, indent=2, sort_keys=True) + "\n")
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--registry", type=Path, help="Use a saved export-migration-registry.mjs result")
    parser.add_argument("--revision", help="Record the baseline commit for reproducibility")
    parser.add_argument("--verify-sources", action="store_true", help="Rehash indexed SVG files")
    parser.add_argument("--source-digests", type=Path, help="Validate a supplied complete source digest list")
    parser.add_argument("--sheet", type=Path, action="append", default=[], help="Inspect an additional annotated SVG")
    args = parser.parse_args()
    files = {"index": CAT / "source-index.json.gz", "curated": CAT / "catalogue.json",
             "shared": CAT / "shared-components.json", "proposals": CAT / "shared-component-proposals.json"}
    with gzip.open(files["index"], "rt") as stream:
        index = json.load(stream)
    if args.verify_sources:
        for name, expected in index["sources"].items():
            path = (ROOT / name).resolve()
            if not path.is_relative_to(ROOT / "public/images") or digest(path) != expected:
                raise ValueError("Source SVG digest mismatch: " + name)
    evidence = verify_digest_evidence(args.source_digests, index["sources"]) if args.source_digests else None
    data = {key: json.loads(path.read_text()) for key, path in files.items() if key != "index"}
    if args.registry:
        registry = json.loads(args.registry.read_text())
    else:
        registry = json.loads(subprocess.check_output(
            ["node", str(ROOT / "scripts/scs-catalogue/export-migration-registry.mjs")], cwd=ROOT, text=True))
    if registry.get("version") != 1:
        raise ValueError("Unsupported registry export")
    hashes = {key: digest(path) for key, path in files.items()}
    hashes["registry"] = hashlib.sha256(json.dumps(registry, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    summary = write_reports(inventory(index, data["curated"], data["shared"], data["proposals"], registry["hulls"]),
                            index, hashes, args.output_dir, args.revision, args.verify_sources,
                            [inspect_svg(path) for path in args.sheet], evidence)
    print(json.dumps({k: summary[k] for k in ("componentCount", "classifications", "flags", "indexedSourceCount")}, indent=2))


if __name__ == "__main__":
    main()
