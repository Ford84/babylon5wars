import copy
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
PLAN = ROOT / "docs/scs-sheet-migration/stage-4/battlewagon.json"
SHEET = ROOT / "public/images/raider-battlewagon-v4-schematic.svg"


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts/scs-catalogue" / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


migration = load("migration", "migrate-preserved-sheet.py")
composer = load("composer", "compose.py")
compact = load("compact", "compact_scs.py")


class PreservedMigrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = json.loads(PLAN.read_text())
        cls.hull = migration.migrated_hull(migration.read_hull(cls.plan["hullModule"]), cls.plan)

    def test_registered_sheet_and_source_record(self):
        result = migration.validate(composer.parse_svg(SHEET), self.plan, self.hull, composer)
        self.assertEqual(result, {"valid": True, "systems": 32, "damageCells": 522,
                                  "allTrackedCells": 542, "mounts": 13})
        self.assertEqual(self.hull["scsImage"], "/images/" + SHEET.name)
        original = migration.source_record(self.hull, self.plan)
        self.assertEqual(migration.sha(migration.canonical(original)), self.plan["sourceRecordSha256"])
        self.assertEqual([m["arc"] for m in original["weaponMounts"]],
                         [m["arc"] for m in self.hull["weaponMounts"]])

    def test_compact_module_expands_to_registered_geometry(self):
        script = """import s from './shared/ships/raider/raider-battlewagon-v3-2e-sf-scs.mjs';
import h from './shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs';
console.log(JSON.stringify([s,h.scs]));"""
        raw = subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT, text=True)
        encoded, expanded = json.loads(raw)
        self.assertEqual(compact.expand_record({"scs": encoded})["scs"], expanded)
        self.assertEqual(len(encoded["compactSystems"]), 32)
        self.assertEqual(sum("rects" not in s["grid"] for s in encoded["compactSystems"]), 30)

    def test_runtime_presentation_matches_the_build(self):
        script = """import h from './shared/ships/raider/raider-battlewagon-v3-2e-sf.mjs';
import {withPreservedSheet} from './shared/scs-sheet-presentations.mjs';
console.log(JSON.stringify(withPreservedSheet(h)));"""
        raw = subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT, text=True)
        self.assertEqual(migration.canonical(json.loads(raw)), migration.canonical(self.hull))

    def test_tampering_and_clipping_are_rejected(self):
        root = composer.parse_svg(SHEET)
        diagram = next(n for n in root if n.get("data-preserved-diagram"))
        diagram.set("transform", "scale(1)")
        with self.assertRaisesRegex(ValueError, "vectors"):
            migration.validate(root, self.plan, self.hull, composer)
        plan = copy.deepcopy(self.plan)
        plan["sourceBounds"] = [60, 158, 512, 500]
        plan["exclude"] = []
        with self.assertRaisesRegex(ValueError, "clipped"):
            migration.check_inputs(plan, self.hull, composer)
        hull = copy.deepcopy(self.hull)
        hull["weaponMounts"][0]["arc"]["start"] += 1
        with self.assertRaisesRegex(ValueError, "record differs"):
            migration.check_inputs(self.plan, hull, composer)

    def test_template_content_tampering_is_rejected(self):
        root = composer.parse_svg(SHEET)
        slot = next(n for n in root.iter() if n.get("data-slot") == "shipName")
        next(iter(slot)).text = "Other Ship"
        with self.assertRaises(ValueError):
            migration.validate(root, self.plan, self.hull, composer)

    def test_build_is_reproducible(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "sheet.svg"
            script = ROOT / "scripts/scs-catalogue/migrate-preserved-sheet.py"
            subprocess.run(["python3", str(script), "build", str(PLAN), str(output)], cwd=ROOT,
                           env={**os.environ, "PYTHONHASHSEED": "42"}, check=True, capture_output=True)
            self.assertEqual(output.read_bytes(), SHEET.read_bytes())

    def test_artwork_can_be_inlined_safely(self):
        root = composer.parse_svg(SHEET)
        allowed = {"svg", "symbol", "g", "path", "text", "tspan", "image", "defs", "use",
                   "clipPath", "mask", "rect", "line", "polygon", "polyline", "circle", "ellipse", "title"}
        def visit(node):
            if node.tag == migration.S+"metadata": return
            self.assertTrue(node.tag.startswith(migration.S))
            self.assertIn(node.tag.split("}")[-1], allowed)
            for key, value in node.attrib.items():
                key = key.split("}")[-1]
                self.assertFalse(key.lower().startswith("on"))
                self.assertNotEqual(key, "style")
                if key == "href":
                    value = re.sub(r"\s", "", value) if value.startswith("data:image/") else value
                    self.assertRegex(value, r"^(?:#[-\w.]+|data:image/(?:png|jpeg);base64,[A-Za-z0-9+/=]+)$")
                if re.search(r"url\s*\(", value, re.I):
                    self.assertRegex(value, r"^url\(#[-\w.]+\)$")
            for child in node: visit(child)
        visit(root)


if __name__ == "__main__":
    unittest.main()
