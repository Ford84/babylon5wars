import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)


class ApprovedArtworkTests(unittest.TestCase):
    def test_instance_override_cannot_bypass_shared_grid_review(self):
        plan = json.loads((C.CAT / "templates/examples/standard-ship-plan.json").read_text())
        plan["placements"] = [{"id": "component-raider-battlewagon-v3-2e-sf-forward-structure",
                               "region": "shipDiagram", "approvedArtwork": True}]
        with self.assertRaisesRegex(ValueError, "reviewed shared catalogue vector"):
            C.compose(plan)


if __name__ == "__main__":
    unittest.main()
