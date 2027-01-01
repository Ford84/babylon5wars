import gzip
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("types_catalogue", ROOT / "scripts/scs-catalogue/catalogue-component-types.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class ComponentTypeTests(unittest.TestCase):
    def test_installations_share_labelled_type(self):
        catalogue, mapping = module.build([
            {"id": "engine-a", "kind": "engine"},
            {"id": "engine-b", "kind": "engine"},
            {"id": "jump", "kind": "jump-engine"},
            {"id": "gun-a", "kind": "weapon", "weaponId": "laser"},
            {"id": "gun-b", "kind": "weapon", "weaponId": "laser"},
        ])
        self.assertEqual(catalogue["typeCount"], 3)
        self.assertEqual({m["typeId"] for m in mapping}, {"engine", "jump-engine", "weapon:laser"})

    def test_legacy_labels_and_unknowns(self):
        self.assertEqual(module.classify({"id": "forward-structure"}), ("structure", "structure"))
        with self.assertRaisesRegex(ValueError, "Unlabelled"):
            module.classify({"id": "unknown"})
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            module.build([{"id": "x", "kind": "engine"}] * 2)

    def test_committed_catalogue_covers_baseline(self):
        base = ROOT / "docs/scs-sheet-migration"
        with gzip.open(base / "stage-1/components.jsonl.gz", "rt") as stream:
            catalogue, mapping = module.build(json.loads(line) for line in stream if line.strip())
        self.assertEqual(catalogue, json.loads((base / "component-types/catalogue.json").read_text()))
        with gzip.open(base / "component-types/installations.jsonl.gz", "rt") as stream:
            self.assertEqual(mapping, [json.loads(line) for line in stream])
        self.assertEqual(catalogue["installationCount"], 7564)


if __name__ == "__main__":
    unittest.main()
