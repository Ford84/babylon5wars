import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[2]


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


compact = load_module("compact", "scripts/scs-catalogue/compact_scs.py")
composer = load_module("composer", "scripts/scs-catalogue/compose.py")
EXAMPLE = {"id": "engine-a", "typeId": "engine", "section": "aft", "armour": 4,
           "grid": {"origin": [150, 300], "rows": [3, 2], "size": [6, 6], "gap": [0, 1]}}


class CompactTests(unittest.TestCase):
    def test_centred_rows_and_identifiers(self):
        system = compact.expand_system(EXAMPLE)
        self.assertEqual(system["damageBoxes"][3], {"id": "engine-a:4", "rect": [153, 307, 159, 313]})
        self.assertEqual(system["boxes"], 5)
        self.assertEqual(system["kind"], "engine")
        self.assertEqual(compact.compact_system(system)["grid"]["gap"], [0, 1])

    def test_irregular_geometry_and_custom_ids_round_trip(self):
        item = copy.deepcopy(EXAMPLE)
        item["grid"] = {"rows": [2], "ids": ["a", "b"], "rects": [[1, 2, 4, 5], [7, 3, 11, 8]]}
        system = compact.expand_system(item)
        self.assertEqual(compact.expand_system(compact.compact_system(system)), system)

    def test_rejects_conflicts_and_invalid_types(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            compact.expand_systems([EXAMPLE, EXAMPLE])
        item = copy.deepcopy(EXAMPLE)
        item["typeId"] = "missing"
        with self.assertRaisesRegex(ValueError, "Unknown"):
            compact.expand_system(item)
        item = copy.deepcopy(EXAMPLE)
        item["grid"]["ids"] = ["same"] * 5
        with self.assertRaisesRegex(ValueError, "IDs"):
            compact.expand_system(item)
        with self.assertRaisesRegex(ValueError, "Choose systems"):
            compact.expand_record({"scs": {"systems": [], "compactSystems": [EXAMPLE]}})

    def test_battlewagon_geometry_round_trip(self):
        module = "./shared/ships/raider/raider-battlewagon-v3-2e-sf-scs.mjs"
        raw = subprocess.check_output(["node", "--input-type=module", "-e",
            "import s from '" + module + "'; console.log(JSON.stringify(s))"], cwd=ROOT, text=True)
        original = compact.expand_record({"scs": json.loads(raw)})
        encoded = compact.compact_record(original)
        self.assertEqual(compact.expand_record(encoded), original)
        self.assertEqual(len(encoded["scs"]["compactSystems"]), 32)
        self.assertLess(sum("rects" in s["grid"] for s in encoded["scs"]["compactSystems"]), 32)

    def test_sheet_data_accepts_compact_record(self):
        sheet = load_module("sheet", "scripts/scs-catalogue/ship-sheet-data.py")
        record = {"id": "test", "scs": {"compactSystems": [EXAMPLE]}}
        result = sheet.record_from_spec({"record": record})
        self.assertEqual(result["scs"]["systems"][0]["boxes"], 5)
        self.assertIn("compactSystems", record["scs"])

    def test_compact_record_drives_template_grids(self):
        raw = subprocess.check_output(["node", "--input-type=module", "-e",
            "import h from './shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs'; console.log(JSON.stringify(h))"],
            cwd=ROOT, text=True)
        hull = compact.compact_record(json.loads(raw))
        hull["scs"]["compactSystems"] = [s for s in hull["scs"]["compactSystems"] if s["id"] == "forward_structure"]
        plan = {"template": "standard-ship", "shipData": {"record": hull},
                "inventoryLayout": {"enabled": False}, "compactGrids": True}
        root = composer.compose(plan)
        self.assertTrue(composer.validate_template_sheet(root)["valid"])
        self.assertTrue(any(n.get("data-compact-grid") == "forward_structure" for n in root.iter()))

    def test_template_render_and_validation(self):
        plan = json.loads((ROOT / "assets/scs-catalogue/templates/examples/standard-ship-plan.json").read_text())
        plan.pop("placements")
        plan["compactGrids"] = [EXAMPLE]
        root = composer.compose(plan)
        self.assertTrue(composer.validate_template_sheet(root)["valid"])
        grid = next(n for n in root.iter() if n.get("data-compact-grid") == "engine-a")
        cell = next(n for n in grid.iter() if n.get("data-damage-cell"))
        cell.set("width", "999")
        with self.assertRaisesRegex(ValueError, "differs"):
            composer.validate_template_sheet(root)

    def test_grid_overlap_and_missing_group_rejected(self):
        plan = json.loads((ROOT / "assets/scs-catalogue/templates/examples/standard-ship-plan.json").read_text())
        plan.pop("placements")
        other = {**EXAMPLE, "id": "engine-b"}
        plan["compactGrids"] = [EXAMPLE, other]
        with self.assertRaisesRegex(ValueError, "overlaps"):
            composer.compose(plan)
        plan["compactGrids"] = [EXAMPLE]
        root = composer.compose(plan)
        root.remove(next(n for n in root if n.get("data-compact-grid")))
        with self.assertRaises(ValueError):
            composer.validate_template_sheet(root)


if __name__ == "__main__":
    unittest.main()
