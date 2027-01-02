"""Audit source-backed SCS selections without generating or changing artwork."""
import argparse
import collections
import gzip
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CAT = ROOT / "assets/scs-catalogue"


def audit(root=ROOT, verify_sources=False):
    cat = root / "assets/scs-catalogue"
    with gzip.open(cat / "source-index.json.gz", "rt", encoding="utf-8") as f:
        index = json.load(f)
    curated = json.loads((cat / "catalogue.json").read_text())["entries"]
    generated = json.loads((cat / "record-cards.json").read_text())
    icons = json.loads((cat / "legend-icons.json").read_text())["icons"]
    sources = index["sources"]
    selections = index["entries"]
    problems = []
    ids = set()
    counts = collections.Counter()
    kinds = collections.Counter()
    source_rows = {}
    review = collections.defaultdict(list)
    for source, digest in sorted(sources.items()):
        path = Path(source)
        if path.is_absolute() or ".." in path.parts or not source.endswith(".svg"):
            problems.append({"source": source, "issue": "invalid-source-path"})
        source_rows[source] = {"sha256": digest, "components": 0, "cards": 0}
    for e in selections:
        ident = e["id"]
        if ident in ids:
            problems.append({"id": ident, "issue": "duplicate-selection-id"})
        ids.add(ident)
        kind = e["kind"]
        status = e.get("status", "unspecified")
        counts[kind + ":" + status] += 1
        if status in ("needs-outline-review", "shared-frame-review"):
            review[status].append(ident)
        if kind == "weapon-card" and e.get("matchBasis") == "name-only":
            review["name-only-card-match"].append(ident)
        if kind == "weapon-card" and not e.get("weaponId"):
            review["unlinked-card"].append(ident)
        if kind == "ship-component":
            kinds[e.get("systemKind", "unknown")] += 1
        source = e.get("source")
        if source not in source_rows:
            problems.append({"id": ident, "issue": "unregistered-source"})
        elif kind in ("ship-component", "weapon-card"):
            source_rows[source]["components" if kind == "ship-component" else "cards"] += 1
        if not e.get("elements"):
            problems.append({"id": ident, "issue": "missing-element-references"})
    for e in curated:
        if e["id"] in ids:
            problems.append({"id": e["id"], "issue": "duplicate-selection-id"})
        ids.add(e["id"])
        if e.get("source") not in sources:
            problems.append({"id": e["id"], "issue": "unregistered-curated-source"})
        elif e.get("sourceSha256") != sources[e["source"]]:
            problems.append({"id": e["id"], "issue": "curated-source-hash-mismatch"})
    checked = 0
    if verify_sources:
        references = collections.defaultdict(list)
        for e in selections:
            references[e.get("source")].append(e)
        for e in curated:
            references[e.get("source")].append(e)
        for source, digest in sorted(sources.items()):
            path = root / source
            if not path.resolve().is_relative_to(root.resolve()) or not path.is_file():
                problems.append({"source": source, "issue": "source-unavailable"})
                continue
            data = path.read_bytes()
            checked += 1
            if hashlib.sha256(data).hexdigest() != digest:
                problems.append({"source": source, "issue": "source-hash-mismatch"})
            try:
                tree = ET.fromstring(data)
            except ET.ParseError:
                problems.append({"source": source, "issue": "invalid-svg"})
                continue
            svg_ids = {n.get("id") for n in tree.iter() if n.get("id")}
            # Match the scanner's deterministic IDs for originally unlabelled SVG elements.
            tags = {"{http://www.w3.org/2000/svg}" + t for t in
                    ("path", "rect", "text", "line", "polygon", "use", "circle", "ellipse", "g")}
            number = 0
            for node in tree.iter():
                if node.tag in tags and not node.get("id"):
                    while "scscan" + str(number) in svg_ids:
                        number += 1
                    svg_ids.add("scscan" + str(number))
                    number += 1
            for e in references[source]:
                missing = sorted(set(e.get("elements", [])) - svg_ids)
                if missing:
                    problems.append({"id": e["id"], "source": source,
                                     "issue": "missing-svg-elements", "elements": missing})
    return {
        "version": 1,
        "summary": {
            "sourceSheets": len(sources),
            "sourceSelections": dict(sorted(counts.items())),
            "componentKinds": dict(sorted(kinds.items())),
            "curatedCards": sum(e["kind"] == "weapon-card" for e in curated),
            "curatedComponents": sum(e["kind"] == "ship-component" for e in curated),
            "generatedCards": len(generated),
            "keyIcons": len(icons),
            "sourceFilesChecked": checked,
            "metadataIssues": len(problems),
        },
        "sources": source_rows,
        "reviewQueue": {k: sorted(v) for k, v in sorted(review.items())},
        "issues": problems,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-sources", action="store_true",
                        help="Read original SVGs and check hashes and element IDs")
    parser.add_argument("--output", type=Path, help="Write full JSON report")
    args = parser.parse_args()
    report = audit(verify_sources=args.verify_sources)
    if args.output:
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(report["summary"], indent=2))
    return int(bool(report["issues"]))


if __name__ == "__main__":
    raise SystemExit(main())
