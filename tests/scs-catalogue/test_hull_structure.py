import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)


class HullStructureTests(unittest.TestCase):
    def plan(self, placement):
        p = json.loads((C.CAT / "templates/examples/standard-ship-plan.json").read_text())
        p["placements"] = [placement]
        return p

    def test_original_structure_vector_roundtrip(self):
        root = ET.fromstring(ET.tostring(C.compose(self.plan({"id": "kind:structure", "region": "shipDiagram"}))))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        group = next(n for n in root.iter() if n.get("data-catalogue-id") == "kind:structure")
        self.assertEqual(group.get("data-shared-component-id"), "kind:structure")
        self.assertIsNone(group.get("data-hull-structure"))
        next(group.iter(C.S + "path")).set("d", "M0 0")
        with self.assertRaisesRegex(ValueError, "vector artwork differs"):
            C.validate_template_sheet(root)

    def test_linked_installation_uses_reviewed_vector(self):
        ident = "component-raider-battlewagon-v3-2e-sf-forward-structure"
        root = C.compose(self.plan({"id": ident, "region": "shipDiagram"}))
        group = next(n for n in root.iter() if n.get("data-catalogue-id") == ident)
        self.assertEqual(group.get("data-shared-component-id"), "kind:structure")
        self.assertTrue(C.validate_template_sheet(root)["valid"])

    def test_generated_structure_is_rejected(self):
        placement = {"id": "kind:structure", "region": "shipDiagram",
                     "structure": {"section": "forward", "capacity": 5, "cellIds": ["1", "2", "3", "4", "5"]}}
        with self.assertRaisesRegex(ValueError, "geometry is disabled"):
            C.compose(self.plan(placement))


if __name__ == "__main__":
    unittest.main()
