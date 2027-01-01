"""Resolve labelled component types for SCS import plans."""
import json
from functools import lru_cache
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[2] / "assets/scs-catalogue"


def read(name):
    return json.loads((ASSETS / name).read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def definitions():
    return read("component-type-definitions.json")["definitions"]


def definition(type_id):
    entries = definitions()
    if type_id not in entries:
        raise ValueError("Unknown component type: " + str(type_id))
    return entries[type_id]


def resolve(type_id):
    item = definition(type_id)
    artwork_id, weapon_id = item["artworkId"], item["weaponRecordId"]
    return {
        "definition": item,
        "artwork": read("shared-components.json")["systems"][artwork_id] if artwork_id else None,
        "criticalProfile": read("critical-links.json")["profiles"][item["criticalProfileId"]],
        "weaponRecord": read("weapon-records.json")[weapon_id] if weapon_id else None,
        "approvedCard": read("custom-artwork/card-approvals.json").get(type_id) if weapon_id else None,
    }


def placement(item):
    """Translate an explicit type reference into the existing composer ID."""
    if "typeId" not in item:
        return item
    if "id" in item:
        raise ValueError("Specify either typeId or id for a placement")
    entry = definition(item["typeId"])
    if not entry["artworkId"]:
        raise ValueError("No catalogue artwork for component type: " + item["typeId"])
    return {**{k: v for k, v in item.items() if k != "typeId"}, "id": entry["artworkId"]}
