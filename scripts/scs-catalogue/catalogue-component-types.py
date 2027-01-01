"""Group Stage 1 inventory entries by labelled component type."""
import argparse
from collections import Counter
import gzip
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEGACY = {
    "aft-structure": "structure", "forward-structure": "structure",
    "primary-structure": "structure", "command-control": "command",
    "em-gravitic-shield": "shield", "shield-generator": "shield",
    "hangar": "hangar", "impulse-engine": "engine", "jump-engine": "jump-engine",
    "reactor": "reactor", "regenerator": "regenerator", "sensors": "sensor",
    "thruster": "thruster", "tractor": "tractor", "warp-engine": "warp-engine",
    "interceptor-mount": "weapon", "phaser-mount": "weapon",
    "photon-torpedo-mount": "weapon",
}


def classify(row):
    family = row.get("kind") or (row.get("registered") or {}).get("kind")
    if not family:
        family = LEGACY.get(row["id"])
    if not family:
        raise ValueError("Unlabelled component: " + row["id"])
    weapon = row.get("weaponId") if family == "weapon" else None
    # Preserve distinct registered weapon profiles. A generic legacy mount
    # remains a weapon until its specific profile is labelled.
    type_id = "weapon:" + weapon if weapon else family
    return family, type_id


def build(rows):
    families, types, mapping, seen = Counter(), Counter(), [], set()
    family_for = {}
    for row in rows:
        ident = row["id"]
        if ident in seen:
            raise ValueError("Duplicate component: " + ident)
        seen.add(ident)
        family, type_id = classify(row)
        families[family] += 1
        types[type_id] += 1
        family_for[type_id] = family
        mapping.append({"installationId": ident, "typeId": type_id})
    catalogue = {
        "version": 1, "installationCount": len(mapping),
        "familyCount": len(families), "typeCount": len(types),
        "families": dict(sorted(families.items())),
        "types": [{"id": k, "family": family_for[k], "installations": v}
                  for k, v in sorted(types.items())],
    }
    return catalogue, sorted(mapping, key=lambda x: x["installationId"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", type=Path, default=ROOT / "docs/scs-sheet-migration/stage-1/components.jsonl.gz")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/scs-sheet-migration/component-types")
    args = parser.parse_args()
    with gzip.open(args.inventory, "rt", encoding="utf-8") as stream:
        catalogue, mapping = build(json.loads(line) for line in stream if line.strip())
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "catalogue.json").write_text(json.dumps(catalogue, indent=2) + "\n", encoding="utf-8")
    with (args.output / "installations.jsonl.gz").open("wb") as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=0) as zipped:
            for row in mapping:
                zipped.write((json.dumps(row, separators=(",", ":")) + "\n").encode())
    print(json.dumps({k: catalogue[k] for k in ("installationCount", "familyCount", "typeCount")}, indent=2))


if __name__ == "__main__":
    main()
