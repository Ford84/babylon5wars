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


def shared_digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def expand_elements(parts):
    """Inclusive ranges of numeric IDs from one source, in source document order."""
    result = []
    for token in parts:
        if ".." not in token:
            result.append(token)
            continue
        match = re.fullmatch(r"(scscan|telgar)([0-9]+)\.\.([0-9]+)", token)
        if not match or not 0 < int(match[3]) - int(match[2]) <= 5000:
            raise ValueError("Invalid source range: " + token)
        result.extend(match[1] + str(n) for n in range(int(match[2]), int(match[3]) + 1))
    if not result or len(set(result)) != len(result):
        raise ValueError("Empty or repeated source selection")
    return result


def component_paths(svg):
    """Collect painted paths only. Definitions can contain glyphs and clip rectangles."""
    for node in svg:
        if node.tag == SVG + "defs":
            continue
        if node.tag == SVG + "path":
            yield node
        elif node.tag in (SVG + "g", SVG + "svg"):
            yield from component_paths(node)
        elif node.tag not in (SVG + "text", SVG + "use", SVG + "title", SVG + "desc"):
            raise ValueError("Unexpected geometry in printed component: " + node.tag)


def check_printed_grid(svg, evidence):
    # These donors use square subpaths with a 1.44 or 1.5 pt stroke. Curved
    # armour symbols are excluded. Some sources stroke many cells at once.
    paths = list(component_paths(svg))
    cells = sum(p.get("d", "").count("M") for p in paths
                if p.get("stroke-width") in ("1.44", "1.5") and "C" not in p.get("d", ""))
    if len(paths) != evidence["paths"] or cells != evidence["cells"]:
        raise ValueError("Printed component differs from the reviewed path or cell count")


class SharedComponents:
    """Reference artwork and rule links. Installations retain their own geometry."""

    def __init__(self, library):
        cat = library.root / "assets/scs-catalogue"
        manifest = json.loads((cat / "shared-components.json").read_text())
        proposal = json.loads((cat / "shared-component-proposals.json").read_text())
        weapons = json.loads((cat / "weapon-records.json").read_text())
        custom = json.loads((cat / "custom-artwork.json").read_text())
        self.approved_cards = {}
        registers = ((custom.get("approvedCardRegister"), "user-approved-custom"),
                     (custom.get("sourceCardRegister"), "source-transcription"))
        for register, status in registers:
            if not register:
                continue
            register_path = (cat / register).resolve()
            if not register_path.is_relative_to(cat.resolve()):
                raise ValueError("Invalid approved card register")
            for key, card in json.loads(register_path.read_text()).items():
                wid = key.removeprefix("weapon:")
                path = (cat / card["file"]).resolve()
                if (not key.startswith("weapon:") or wid not in weapons or
                    key in self.approved_cards or card.get("status") != status or
                    card.get("weaponRecordSha256") != shared_digest(weapons[wid]) or
                    not path.is_relative_to(cat.resolve()) or
                    hashlib.sha256(path.read_bytes()).hexdigest() != card["sha256"]):
                    raise ValueError("Approved custom card needs review: " + key)
                if status == "source-transcription" and (
                    not card.get("source") or not isinstance(card.get("sourcePdfPage"), int) or
                    card["sourcePdfPage"] < 1 or
                    not re.fullmatch(r"[0-9a-f]{64}", card.get("sourcePdfSha256", ""))):
                    raise ValueError("Missing source card provenance: " + key)
                svg = ET.parse(path).getroot()
                require_vectors(svg)
                box = list(map(float, svg.get("viewBox", "").split()))
                if len(box) != 4 or min(box[2:]) <= 0 or not all(map(math.isfinite, box)):
                    raise ValueError("Invalid approved card bounds: " + key)
                self.approved_cards[key] = {**card, "viewBox": box, "path": path}
        index_hash = hashlib.sha256((cat / "source-index.json.gz").read_bytes()).hexdigest()
        if any(m["version"] != 1 or m["sourceIndexSha256"] != index_hash for m in (manifest, proposal)):
            raise ValueError("Shared component index needs reconciliation")
        self.art = source_artwork()
        self.art.ROOT = library.root
        self.systems = manifest["systems"]
        self.sources = manifest["sources"]
        self.links = {}
        aliases = manifest["legacyAliases"]
        if set(aliases) != set(proposal["unresolvedInstanceIds"]):
            raise ValueError("Incomplete legacy component mappings")
        for ident, key in proposal["instanceToSystem"].items():
            e = library.entries[ident]
            expected = "weapon:" + e["weaponId"] if e["systemKind"] == "weapon" else "kind:" + e["systemKind"]
            if expected != key:
                raise ValueError("Mismatched mechanical link: " + ident)
            self.links[ident] = key
        for ident, key in manifest["overrides"].items():
            if self.links[ident] != "kind:shield" or key != "kind:em-shield":
                raise ValueError("Invalid EM shield variant: " + ident)
            self.links[ident] = key
        for ident, original in aliases.items():
            if library.entries[ident]["source"] != library.entries[original]["source"]:
                raise ValueError("Legacy source differs: " + ident)
            self.links[ident] = self.links[original]
        if set(self.links) != set(library.entries) or set(self.links.values()) != set(self.systems):
            raise ValueError("Incomplete shared component registry")
        if shared_digest(self.links) != manifest["linksSha256"]:
            raise ValueError("Shared installation links need review")
        self.held = set()
        self.rejected = set()
        for key, record in self.systems.items():
            wid = key.removeprefix("weapon:") if key.startswith("weapon:") else None
            donor = record.get("sourceComponentId")
            if donor and (self.links[donor] != key or
                          library.entries[donor]["source"] != record["component"]["source"]):
                raise ValueError("Mismatched source component: " + key)
            if wid and (wid not in weapons or weapons[wid]["id"] != wid or
                        shared_digest(weapons[wid]) != record["weaponRecordSha256"] or
                        record.get("cardStatus") not in ("approved", "missing-printed-icon")):
                raise ValueError("Weapon record needs review: " + key)
            digests = {}
            for part in (("component", "icon", "card") if wid else ("component", "icon")):
                selection = record[part]
                path = selection["source"]
                if path not in library.sources and path != "public/images/grome-telgar-flak-source.svg":
                    raise ValueError("Unknown shared artwork source: " + path)
                if path in library.sources and library.sources[path] != self.sources[path]:
                    raise ValueError("Incorrect source digest: " + path)
                digests[path] = self.sources[path]
                expand_elements(selection["elements"])
                box = selection["viewBox"]
                if len(box) != 4 or not all(map(math.isfinite, box)) or min(box[2:]) <= 0:
                    raise ValueError("Invalid shared artwork bounds")
            rejected = record.get("rejectedGrid")
            if rejected:
                source = rejected["selection"]["source"]
                original = rejected["sourceComponentId"]
                if (self.links.get(original) != key or library.entries[original]["source"] != source
                        or self.sources[source] != library.sources[source] or rejected["cells"] <= 0):
                    raise ValueError("Invalid reconstructed grid record: " + key)
                digests[source] = self.sources[source]
                # A shared system can have both a printed and a custom installation.
                self.rejected.update(i for i, ref in self.links.items()
                                     if ref == key and library.entries[i]["source"] == source)
            evidence = record.get("gridReview", {})
            if evidence.get("status") == "held-reconstructed":
                if not rejected or rejected["selection"] != record["component"]:
                    raise ValueError("Missing rejected selection: " + key)
                self.held.add(key)
            elif (evidence.get("status") != "verified" or not evidence.get("sheet")
                  or not re.fullmatch("[a-f0-9]{64}", evidence.get("pdfSha256", ""))
                  or any(type(evidence.get(n)) is not int or evidence[n] <= 0
                         for n in ("cells", "paths", "page"))
                  or (rejected and rejected["selection"]["source"] == record["component"]["source"])):
                raise ValueError("A verified PDF grid is required: " + key)
            body = {k: v for k, v in record.items() if k != "reviewSha256"}
            if shared_digest([key, body, digests]) != record["reviewSha256"]:
                raise ValueError("Shared artwork needs review: " + key)

    def require_grid(self, ident):
        if ident in self.rejected or self.links.get(ident, ident) in self.held:
            raise ValueError("Placement blocked for reconstructed damage grid: " + ident)

    def export(self, key, part="component", draft=False):
        if part in ("component", "icon") and (not draft or key in self.rejected):
            self.require_grid(key)
        key = self.links.get(key, key)
        if part == "card" and key in self.approved_cards:
            card = self.approved_cards[key]
            raw = card["path"].read_bytes()
            if hashlib.sha256(raw).hexdigest() != card["sha256"]:
                raise ValueError("Approved custom card digest differs: " + key)
            svg = ET.fromstring(raw)
            require_vectors(svg)
            return svg
        if key not in self.systems or part not in ("component", "icon", "card") or part not in self.systems[key]:
            raise ValueError("Unknown shared component or part: " + key)
        record = self.systems[key]
        if part == "card" and record["cardStatus"] != "approved" and not draft:
            raise ValueError("Original card lacks a printed weapon icon: " + key)
        sel = record[part]
        path = sel["source"]
        svg = self.art.extract(path, self.sources[path], expand_elements(sel["elements"]),
                               sel["viewBox"], clip=True)
        require_vectors(svg)
        if part == "component" and key not in self.held:
            check_printed_grid(svg, record["gridReview"])
        return svg

    def register(self, entries):
        """Link existing catalogue entries without overwriting any placement data."""
        for ident, key in self.links.items():
            entries[ident] = {**entries[ident], "sharedComponentId": key}
        for key, item in self.systems.items():
            weapon = key.startswith("weapon:")
            kind = "weapon" if weapon else ("shield" if key == "kind:em-shield" else key[5:])
            for part in ("component", "card"):
                if part == "card" and item.get("cardStatus") != "approved" and key not in self.approved_cards:
                    continue
                ident = key if part == "component" else "shared-card-" + key[7:]
                if ident in entries:
                    raise ValueError("Duplicate shared component: " + ident)
                source = item[part]["source"]
                entry = dict(id=ident, sharedComponentId=key, sharedPart=part, label=item["label"],
                             viewBox=item[part]["viewBox"], source=source, sha256=self.sources[source],
                             kind="ship-component" if part == "component" else "weapon-card",
                             status="held-reconstructed" if ident in self.held else "reviewed-source",
                             systemKind=kind)
                if weapon:
                    entry.update(weaponId=key[7:], matchBasis="reviewed-source")
                if part == "card" and key in self.approved_cards:
                    card = self.approved_cards[key]
                    entry.update(source="assets/scs-catalogue/" + card["file"],
                                 sha256=card["sha256"], viewBox=card["viewBox"],
                                 status=card["status"],
                                 matchBasis=("reviewed-source" if card["status"] == "source-transcription" else card["status"]))
                entries[ident] = entry

    def audit(self):
        blocked = []
        cards = 0
        for key, item in self.systems.items():
            self.export(key, draft=key in self.held)
            self.export(key, "icon", draft=key in self.held)
            if "card" in item:
                self.export(key, "card", draft=True)
                if item["cardStatus"] == "approved" or key in self.approved_cards:
                    cards += 1
                else:
                    blocked.append(key)
        return dict(systems=len(self.systems), installations=len(self.links),
                    verifiedGrids=len(self.systems) - len(self.held), heldGrids=sorted(self.held),
                    rejectedDonors=sorted(k for k, v in self.systems.items() if "rejectedGrid" in v),
                    sources=len(self.sources), approvedCards=cards, blockedCards=blocked)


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
        self.has_shared_manifest = (cat / "shared-components.json").is_file()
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

    check_vectors = staticmethod(require_vectors)

    @property
    def shared(self):
        if not hasattr(self, "_shared"):
            self._shared = SharedComponents(self)
        return self._shared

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
        # Keep the historical visual review intact, but source evidence takes priority.
        if self.has_shared_manifest and ident in self.shared.rejected:
            status = "rejected"
            review = {"note": "Custom damage grid. See the shared grid source review."}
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
    sub.add_parser("shared-audit")
    sub.add_parser("shared-list")
    listing = sub.add_parser("list")
    listing.add_argument("--kind")
    listing.add_argument("--source")
    inspect = sub.add_parser("inspect")
    inspect.add_argument("id")
    export = sub.add_parser("export")
    export.add_argument("id")
    export.add_argument("output", type=Path)
    export.add_argument("--shared", action="store_true", help="Resolve the shared component or installation ID")
    export.add_argument("--draft", action="store_true", help="Allow unapproved source selections for review")
    export.add_argument("--part", choices=("component", "icon", "card"), default="component")
    audit = sub.add_parser("audit")
    audit.add_argument("--extract", action="store_true", help="Check every source extraction")
    args = parser.parse_args()
    try:
        lib = ComponentLibrary()
        if args.command == "shared-audit":
            result = lib.shared.audit()
        elif args.command == "shared-list":
            result = lib.shared.systems
        elif args.command == "list":
            result = [lib.selection(i) for i in sorted(lib.entries)
                      if (not args.kind or lib.entries[i].get("systemKind") == args.kind)
                      and (not args.source or lib.entries[i].get("source") == args.source)]
        elif args.command == "inspect":
            result = lib.selection(args.id)
        elif args.command == "export":
            if args.shared or args.id.startswith(("weapon:", "kind:")):
                svg = lib.shared.export(args.id, args.part, args.draft)
            elif args.part == "card":
                raise ValueError("Select --shared to export the original card")
            else:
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
