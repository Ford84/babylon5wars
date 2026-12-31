import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
STRUCTURE = "component-raider-battlewagon-v3-2e-sf-forward-structure"


class ApprovedArtworkTests(unittest.TestCase):
    def plan(self):
        plan = json.loads((C.CAT / "templates/examples/standard-ship-plan.json").read_text())
        plan.pop("componentGeometry", None)
        plan["placements"] = [{"id": STRUCTURE, "region": "shipDiagram", "approvedArtwork": True}]
        return plan

    def test_source_vectors_and_key_roundtrip(self):
        root = ET.fromstring(ET.tostring(C.compose(self.plan())))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        placed = next(n for n in root.iter() if n.get("data-approved-artwork"))
        key = next(n for n in root.iter() if n.get("data-key-icon") == STRUCTURE)
        self.assertIsNotNone(key)
        self.assertFalse(any(n.tag == C.S + "image" for n in placed.iter()))
        path = next(n for n in placed.iter() if n.tag == C.S + "path")
        path.set("d", "M0 0")
        with self.assertRaisesRegex(ValueError, "vector artwork differs"):
            C.validate_template_sheet(root)

    def test_unapproved_artwork_is_blocked(self):
        plan = self.plan()
        plan["placements"][0]["id"] = "component-raider-battlewagon-v3-2e-sf-w-01"
        with self.assertRaisesRegex(ValueError, "visual approval"):
            C.compose(plan)


if __name__ == "__main__":
    unittest.main()
