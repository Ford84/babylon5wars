"""Browse and export original SVG component selections with source-bound reviews."""
import argparse
import collections
import gzip
import hashlib
import importlib.util
import json
import math
import re
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
SVG = "{http://www.w3.org/2000/svg}"


class VectorRequired(ValueError):
    pass


def require_vectors(svg):
    """Reject embedded bitmaps and external resources in production artwork."""
    for node in svg.iter():
        if node.tag in (SVG + "image", SVG + "feImage", SVG + "foreignObject", SVG + "script"):
            raise VectorRequired("Non-vector or executable SVG content: " + node.tag.split("}")[-1])
        for key, value in node.attrib.items():
            if key.split("}")[-1] == "href" and not value.startswith("#"):
                raise VectorRequired("External SVG reference")
            if "url(" in value and any(not v.startswith("#") for v in
                    re.findall(r"url\(([^)]*)\)", value)):
                raise VectorRequired("External SVG paint reference")


def source_artwork():
    spec = importlib.util.spec_from_file_location(
        "scs_source_artwork", Path(__file__).with_name("source-artwork.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def fingerprint(selection):
    fields = {k: selection.get(k) for k in
              ("source", "sourceSha256", "elements", "viewBox", "clip", "icon")}
    return hashlib.sha256(json.dumps(fields, sort_keys=True, separators=(",", ":"),
                                     ensure_ascii=False).encode()).hexdigest()


class ComponentLibrary:
    def __init__(self, root=ROOT):
        self.root = root
        cat = root / "assets/scs-catalogue"
        with gzip.open(cat / "source-index.json.gz", "rt", encoding="utf-8") as f:
            index = json.load(f)
        self.sources = index["sources"]
        curated = json.loads((cat / "catalogue.json").read_text())["entries"]
        reviews = json.loads((cat / "component-artwork-reviews.json").read_text())
        if reviews.get("version") != 1 or not isinstance(reviews.get("entries"), dict):
            raise ValueError("Unsupported component artwork reviews")
        self.reviews = reviews["entries"]
        self.entries = {}
        for e in index["entries"] + curated:
            if e.get("kind") != "ship-component":
                continue
            if e["id"] in self.entries:
                raise ValueError("Duplicate component ID: " + e["id"])
            self.entries[e["id"]] = e
        if set(self.reviews) - self.entries.keys():
            raise ValueError("Review refers to an unknown component")

    def selection(self, ident):
        if ident not in self.entries:
            raise ValueError("Unknown component: " + ident)
        e = self.entries[ident]
        review = self.reviews.get(ident, {})
        allowed = {"elements", "viewBox", "clip", "icon", "status", "selectionSha256", "note"}
        if not isinstance(review, dict) or set(review) - allowed:
            raise ValueError("Invalid component review: " + ident)
        source = e.get("source")
        digest = self.sources.get(source)
        if not digest or e.get("sourceSha256", digest) != digest:
            raise ValueError("Unregistered or changed source: " + ident)
        selected = {
            "id": ident, "kind": e.get("systemKind"), "weaponId": e.get("weaponId"),
            "hull": e.get("hull"), "system": e.get("system"),
            "source": source, "sourceSha256": digest,
            "elements": review.get("elements", e.get("elements", [])),
            "viewBox": review.get("viewBox", e.get("viewBox")),
            "clip": review.get("clip", e.get("clip", False)),
            "sourceStatus": e.get("status", "curated-fragment"),
        }
        box = selected["viewBox"]
        if (not isinstance(box, list) or len(box) != 4 or
                any(type(v) not in (int, float) or not math.isfinite(v) for v in box)
                or box[2] <= 0 or box[3] <= 0):
            raise ValueError("Invalid source bounds: " + ident)
        elements = selected["elements"]
        if (not isinstance(elements, list) or
                any(not isinstance(v, str) or not v for v in elements) or
                len(elements) != len(set(elements)) or type(selected["clip"]) is not bool):
            raise ValueError("Invalid source elements: " + ident)
        icon = review.get("icon")
        if icon is not None:
            if (not isinstance(icon, dict) or set(icon) - {"elements", "viewBox", "clip"}
                    or not isinstance(icon.get("elements"), list) or not icon["elements"]
                    or any(not isinstance(v, str) or not v for v in icon["elements"])
                    or len(icon["elements"]) != len(set(icon["elements"]))
                    or type(icon.get("clip", False)) is not bool):
                raise ValueError("Invalid source icon: " + ident)
            ib = icon.get("viewBox")
            if (not isinstance(ib, list) or len(ib) != 4
                    or any(type(v) not in (int, float) or not math.isfinite(v) for v in ib)
                    or ib[2] <= 0 or ib[3] <= 0):
                raise ValueError("Invalid source icon bounds: " + ident)
            icon = {**icon, "clip": icon.get("clip", False)}
        selected["icon"] = icon
        selected["selectionSha256"] = fingerprint(selected)
        status = review.get("status", "pending")
        if status not in ("pending", "approved", "rejected"):
            raise ValueError("Invalid review status: " + ident)
        if status == "approved":
            if (not elements or not icon or review.get("selectionSha256") != selected["selectionSha256"]
                    or not isinstance(review.get("note"), str) or not review["note"].strip()):
                raise ValueError("Approval requires matching selection fingerprint and review note: " + ident)
        selected["reviewStatus"] = status
        selected["reviewNote"] = review.get("note")
        return selected

    def export(self, ident, draft=False, part="component"):
        selected = self.selection(ident)
        if not selected["elements"]:
            raise ValueError("Source element references are required: " + ident)
        if not draft and selected["reviewStatus"] != "approved":
            raise ValueError("Component requires visual approval: " + ident)
        art = source_artwork()
        art.ROOT = self.root.resolve()
        if part not in ("component", "icon"):
            raise ValueError("Unknown artwork part: " + str(part))
        piece = selected if part == "component" else selected["icon"]
        if not piece:
            raise ValueError("Source icon selection required: " + ident)
        svg = art.extract(selected["source"], selected["sourceSha256"],
                          piece["elements"], piece["viewBox"], piece.get("clip", False))
        require_vectors(svg)
        metadata = ET.Element(SVG + "metadata", {"data-component-library": "1"})
        metadata.text = json.dumps({**selected, "part": part}, ensure_ascii=False, sort_keys=True,
                                   separators=(",", ":"))
        svg.insert(0, metadata)
        return svg

    def audit(self, extract=False):
        counts = collections.Counter()
        failures = []
        art = source_artwork()
        art.ROOT = self.root.resolve()
        last_source = None
        for ident in sorted(self.entries, key=lambda i: self.entries[i].get("source", "")):
            try:
                item = self.selection(ident)
                counts["review:" + item["reviewStatus"]] += 1
                if not item["elements"]:
                    counts["missing-element-selection"] += 1
                    continue
                counts["source-selections"] += 1
                if not item["icon"]:
                    counts["missing-icon-selection"] += 1
                if extract:
                    if item["source"] != last_source:
                        art.source_tree.cache_clear()
                        last_source = item["source"]
                    svg = art.extract(item["source"], item["sourceSha256"], item["elements"],
                                      item["viewBox"], item["clip"])
                    require_vectors(svg)
                    counts["extracted"] += 1
                    if item["icon"]:
                        icon = item["icon"]
                        svg = art.extract(item["source"], item["sourceSha256"], icon["elements"],
                                          icon["viewBox"], icon["clip"])
                        require_vectors(svg)
                        counts["icons-extracted"] += 1
            except VectorRequired:
                counts["blocked:non-vector"] += 1
            except (ValueError, OSError, ET.ParseError) as exc:
                failures.append({"id": ident, "error": str(exc)})
        return {"components": len(self.entries), "counts": dict(sorted(counts.items())),
                "failures": failures}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    listing = sub.add_parser("list")
    listing.add_argument("--kind")
    listing.add_argument("--source")
    inspect = sub.add_parser("inspect")
    inspect.add_argument("id")
    export = sub.add_parser("export")
    export.add_argument("id")
    export.add_argument("output", type=Path)
    export.add_argument("--draft", action="store_true", help="Allow unapproved source selections for review")
    export.add_argument("--part", choices=("component", "icon"), default="component")
    audit = sub.add_parser("audit")
    audit.add_argument("--extract", action="store_true", help="Check every source extraction")
    args = parser.parse_args()
    try:
        lib = ComponentLibrary()
        if args.command == "list":
            result = [lib.selection(i) for i in sorted(lib.entries)
                      if (not args.kind or lib.entries[i].get("systemKind") == args.kind)
                      and (not args.source or lib.entries[i].get("source") == args.source)]
        elif args.command == "inspect":
            result = lib.selection(args.id)
        elif args.command == "export":
            svg = lib.export(args.id, args.draft, args.part)
            ET.register_namespace("", SVG[1:-1])
            ET.ElementTree(svg).write(args.output, encoding="utf-8", xml_declaration=True)
            return 0
        else:
            result = lib.audit(args.extract)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return int(args.command == "audit" and bool(result["failures"]))
    except (ValueError, OSError, ET.ParseError) as exc:
        parser.exit(1, str(exc) + "\n")


if __name__ == "__main__":
    raise SystemExit(main())
