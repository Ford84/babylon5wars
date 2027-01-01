import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]


def module(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts/scs-catalogue" / file)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


types = module("types", "component-types.py")
builder = module("builder", "build-component-type-definitions.py")


class ComponentDefinitionsTests(unittest.TestCase):
    def test_generated_definitions_match_sources(self):
        expected = builder.build(builder.read(builder.TYPES),
                                 types.read("shared-components.json"),
                                 types.read("critical-links.json"),
                                 types.read("weapon-records.json"))
        self.assertEqual(expected, types.read("component-type-definitions.json"))
        self.assertEqual(len(expected["definitions"]), 110)

    def test_all_references_resolve(self):
        for ident, definition in types.definitions().items():
            resolved = types.resolve(ident)
            self.assertEqual(resolved["criticalProfile"]["id"], definition["criticalProfileId"])
            self.assertEqual(resolved["artwork"] is not None, bool(definition["artworkId"]))
            if definition["weaponRecordId"]:
                self.assertEqual(resolved["weaponRecord"]["id"], definition["weaponRecordId"])

    def test_composer_places_two_engines_from_one_type(self):
        composer = module("composer", "compose.py")
        root = composer.compose({"placements": [
            {"typeId": "engine", "x": 20, "y": 20},
            {"typeId": "engine", "x": 120, "y": 20},
        ]})
        engines = [n for n in root.iter() if n.get("data-catalogue-id") == "kind:engine"]
        self.assertEqual(len(engines), 2)
        self.assertNotEqual(engines[0].get("data-catalogue-index"), engines[1].get("data-catalogue-index"))

    def test_weapon_placement_links_card_and_critical_profile(self):
        composer = module("composer", "compose.py")
        root = composer.compose({"placements": [
            {"typeId": "weapon:flak-cannon", "x": 20, "y": 20},
        ]})
        mount = next(n for n in root.iter() if n.get("data-catalogue-id") == "weapon:flak-cannon")
        self.assertEqual(mount.get("data-weapon-id"), "flak-cannon")
        self.assertEqual(mount.get("data-critical-table-id"), "weapon-basic")
        self.assertTrue(any(n.get("data-catalogue-id") == "shared-card-flak-cannon" for n in root.iter()))

    def test_placement_uses_shared_artwork(self):
        self.assertEqual(types.placement({"typeId": "engine", "x": 12}),
                         {"id": "kind:engine", "x": 12})
        self.assertEqual(types.placement({"typeId": "weapon:flak-cannon"})["id"], "weapon:flak-cannon")
        with self.assertRaisesRegex(ValueError, "No catalogue artwork"):
            types.placement({"typeId": "regenerator"})
        with self.assertRaisesRegex(ValueError, "either typeId or id"):
            types.placement({"typeId": "engine", "id": "other"})
        with self.assertRaisesRegex(ValueError, "Unknown"):
            types.placement({"typeId": "missing"})


if __name__ == "__main__":
    unittest.main()
