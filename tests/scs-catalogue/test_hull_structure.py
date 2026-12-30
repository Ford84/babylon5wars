import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
FORWARD = "component-raider-battlewagon-v3-2e-sf-forward-structure"
AFT = "component-raider-battlewagon-v3-2e-sf-aft-structure"


class HullStructureTests(unittest.TestCase):
    def plan(self):
        p = json.loads((C.CAT / "templates/examples/standard-ship-plan.json").read_text())
        p["placements"] = [{"id": FORWARD, "region": "shipDiagram",
                            "structure": {"section": "forward", "capacity": 5,
                                          "rows": [3, 2], "cellIds": ["F1", "F2", "F3", "F4", "F5"]}}]
        p.pop("componentGeometry", None)
        return p

    def test_editable_hull_blocks_and_validation(self):
        root = ET.fromstring(ET.tostring(C.compose(self.plan())))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        hull = next(n for n in root.iter() if n.get("data-hull-structure"))
        cells = [n.get("data-damage-cell") for n in hull.iter() if n.get("data-damage-cell")]
        self.assertEqual(cells, ["F1", "F2", "F3", "F4", "F5"])
        self.assertFalse(any(n.tag == C.S + "image" for n in hull.iter()))
        data = json.loads(hull.get("data-hull-structure"))
        data["cellIds"][0] = "changed"
        hull.set("data-hull-structure", json.dumps(data))
        with self.assertRaisesRegex(ValueError, "Hull structure geometry differs"):
            C.validate_template_sheet(root)

    def test_reject_nonstructure_and_duplicate_ids(self):
        p = self.plan()
        p["placements"][0]["id"] = "component-raider-battlewagon-v3-2e-sf-w-01"
        with self.assertRaisesRegex(ValueError, "structure catalogue"):
            C.compose(p)
        p = self.plan()
        p["placements"].append({"id": AFT, "region": "shipDiagram",
                                "structure": {"section": "aft", "capacity": 1, "cellIds": ["F1"]}})
        with self.assertRaisesRegex(ValueError, "Duplicate hull"):
            C.compose(p)

    def test_requires_source_cell_ids_and_section(self):
        for change in ({"section": "bow"}, {"cellIds": None}):
            p = self.plan()
            p["placements"][0]["structure"].update(change)
            with self.assertRaises(ValueError):
                C.compose(p)


if __name__ == "__main__":
    unittest.main()
