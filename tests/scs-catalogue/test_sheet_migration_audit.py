from collections import Counter
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "sheet_migration", ROOT / "scripts/scs-catalogue/audit-sheet-migration.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class SheetMigrationTests(unittest.TestCase):
    def fixture(self):
        selection = {"source": "public/images/a.svg", "elements": ["scscan1..3"],
                     "viewBox": [0, 0, 10, 10]}
        entry = dict(selection, id="a", kind="ship-component", hull="h", system="s",
                     systemKind="weapon", weaponId="laser")
        shared = {"overrides": {}, "legacyAliases": {}, "systems": {
            "kind:laser": {"component": selection, "sourceComponentId": "a",
                           "gridReview": {"status": "verified", "cells": 2}}}}
        proposals = {"instanceToSystem": {"a": "kind:laser"}}
        registry = {"h": {"systems": [{"id": "s", "kind": "weapon", "boxes": 2,
                                      "armour": 2, "damageBoxes": [{"id": "d1"}, {"id": "d2"}]}],
                          "weaponMounts": [{"id": "s", "weaponId": "laser",
                                            "arc": {"verified": True}}]}}
        return entry, shared, proposals, registry

    def rows(self, entry, shared, proposals, registry):
        return list(audit.inventory({"entries": [entry]}, {"entries": []}, shared, proposals, registry))

    def test_reviewed_selection_and_mismatch(self):
        entry, shared, proposals, registry = self.fixture()
        row = self.rows(entry, shared, proposals, registry)[0]
        self.assertEqual(row["classification"], "original")
        self.assertTrue(row["indexedSelectionMatchesReview"])
        entry["elements"] = ["scscan9"]
        row = self.rows(entry, shared, proposals, registry)[0]
        self.assertFalse(row["indexedSelectionMatchesReview"])
        self.assertIn("indexed-selection-differs-from-reviewed-crop", row["flags"])

    def test_shared_links_do_not_approve_other_grids(self):
        entry, shared, proposals, registry = self.fixture()
        shared["systems"]["kind:laser"]["sourceComponentId"] = "other"
        shared["systems"]["kind:laser"]["rejectedGrid"] = {"sourceComponentId": "a"}
        row = self.rows(entry, shared, proposals, registry)[0]
        self.assertEqual(row["classification"], "reconstructed")
        self.assertIsNone(row["reviewedSelection"])
        del shared["systems"]["kind:laser"]["rejectedGrid"]
        row = self.rows(entry, shared, proposals, registry)[0]
        self.assertEqual(row["classification"], "unverified")
        self.assertIn("shared-reference-only", row["flags"])

    def test_held_and_registered_mismatches(self):
        entry, shared, proposals, registry = self.fixture()
        shared["systems"]["kind:laser"]["gridReview"] = {"status": "held", "cells": 8}
        registry["h"]["systems"][0]["damageBoxes"] = [{"id": "x"}, {"id": "x"}]
        registry["h"]["weaponMounts"][0]["arc"]["verified"] = False
        row = self.rows(entry, shared, proposals, registry)[0]
        self.assertEqual(row["classification"], "unverified")
        self.assertIn("shared-reference-held", row["flags"])
        self.assertIn("duplicate-damage-ids", row["flags"])
        self.assertIn("weapon-arc-unverified", row["flags"])
        self.assertEqual(row["registered"]["damageBoxes"][0]["id"], "x")

    def test_evidence_and_deterministic_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            proof = root / "proof.json"
            proof.write_text('{"a.svg":"abc"}')
            self.assertEqual(audit.verify_digest_evidence(proof, {"a.svg": "abc"})["matchedSources"], 1)
            with self.assertRaises(ValueError):
                audit.verify_digest_evidence(proof, {"a.svg": "wrong"})
            with self.assertRaises(ValueError):
                audit.verify_digest_evidence(proof, {})
            entry, shared, proposals, registry = self.fixture()
            for directory in ("one", "two"):
                audit.write_reports(self.rows(entry, shared, proposals, registry),
                                    {"sources": {entry["source"]: "abc"}}, {}, root / directory)
            for name in ("components.jsonl.gz", "summary.json"):
                self.assertEqual((root / "one" / name).read_bytes(), (root / "two" / name).read_bytes())
            with gzip.open(root / "one/components.jsonl.gz", "rt") as stream:
                self.assertEqual(json.loads(stream.readline())["id"], "a")

    def test_recorded_inventory_is_internally_consistent(self):
        baseline = ROOT / "docs/scs-sheet-migration/stage-1"
        summary = json.loads((baseline / "summary.json").read_text())
        classifications, flags, identities = Counter(), Counter(), set()
        with gzip.open(baseline / "components.jsonl.gz", "rt") as stream:
            for line in stream:
                row = json.loads(line)
                self.assertNotIn(row["id"], identities)
                identities.add(row["id"])
                classifications[row["classification"]] += 1
                flags.update(row["flags"])
        self.assertEqual(len(identities), summary["componentCount"])
        self.assertEqual(dict(classifications), summary["classifications"])
        self.assertEqual(dict(flags), summary["flags"])
        self.assertEqual(audit.digest(baseline / "source-digests.json"),
                         summary["sourceDigestEvidence"]["sha256"])

    def test_annotated_svg_does_not_infer_approval(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "sheet.svg"
            data = b'<svg><g data-catalogue-id="a"><rect data-damage-cell="d1"/></g><g data-catalogue-id="b" data-component-geometry="generated"/></svg>'
            path.write_bytes(data)
            report = audit.inspect_svg(path)
            self.assertEqual([c["classification"] for c in report["components"]],
                             ["unverified", "reconstructed"])
            self.assertEqual(report["components"][0]["damageCellIds"], ["d1"])
            self.assertEqual(path.read_bytes(), data)
            self.assertEqual(report["sha256"], hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    unittest.main()
