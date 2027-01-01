"""Build shared component references from the labelled type catalogue."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets/scs-catalogue"
TYPES = ROOT / "docs/scs-sheet-migration/component-types/catalogue.json"
OUTPUT = ASSETS / "component-type-definitions.json"


def build(types, shared, critical, weapons):
    definitions = {}
    for entry in types["types"]:
        type_id, family = entry["id"], entry["family"]
        if type_id in definitions:
            raise ValueError("Duplicate type: " + type_id)
        weapon_id = type_id[7:] if type_id.startswith("weapon:") else None
        if weapon_id and weapon_id not in weapons:
            raise ValueError("Unknown weapon record: " + weapon_id)
        shared_id = type_id if weapon_id else "kind:" + family
        artwork = shared["systems"].get(shared_id)
        profile_id = (critical["byWeapon"].get(weapon_id) if weapon_id else
                      critical["byKind"].get(family)) or "unresolved"
        if profile_id not in critical["profiles"]:
            raise ValueError("Unknown critical profile: " + profile_id)
        parts = [part for part in ("component", "icon", "card") if artwork and artwork.get(part)]
        definitions[type_id] = {
            "family": family,
            "criticalProfileId": profile_id,
            "weaponRecordId": weapon_id,
            "artworkId": shared_id if artwork else None,
            "artworkParts": parts,
        }
    return {"version": 1, "definitions": definitions}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = build(read(TYPES), read(ASSETS / "shared-components.json"),
                   read(ASSETS / "critical-links.json"), read(ASSETS / "weapon-records.json"))
    if args.check:
        if read(OUTPUT) != result:
            raise SystemExit("Component type definitions are out of date")
    else:
        OUTPUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
