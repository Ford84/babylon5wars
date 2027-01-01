import importlib.util
import pathlib
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("migration", ROOT / "scripts/scs-catalogue/migrate-sheet.py")
migration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(migration)

SOURCE = '<svg xmlns="http://www.w3.org/2000/svg"><defs><path id="shape" d="M0 0"/></defs><g transform="translate(2 3)"><g id="system" data-component-id="x"><rect id="scscan1"/><path id="armour"/><path id="facing"/></g></g><text id="old-title">Old</text></svg>'
CAT = {"registered": {"kind": "ship-component"}}
PLAN = {"diagramRoots": ["system"], "sourceBounds": [0, 0, 100, 200],
        "targetBounds": [10, 20, 50, 100], "components": [
            {"sourceId": "system", "catalogueId": "registered", "damageCells": ["scscan1"],
             "armour": ["armour"], "weaponOrientations": ["facing"]}]}


class MigrationTests(unittest.TestCase):
    def test_preserves_vectors_context_and_identifiers(self):
        source = ET.fromstring(SOURCE)
        diagram, records = migration.extract(source, PLAN, CAT)
        self.assertIn("scscan1", migration.index(diagram))
        self.assertIn("shape", migration.index(diagram))
        self.assertNotIn("old-title", migration.index(diagram))
        self.assertEqual(records[0]["sha256"], migration.fingerprint(migration.index(source)["system"]))
        self.assertEqual(diagram.get("width"), "50")
        self.assertTrue(any(n.get("transform") == "translate(2 3)" for n in diagram.iter()))

    def test_rejects_missing_cell(self):
        import copy
        plan = copy.deepcopy(PLAN)
        plan["components"][0]["damageCells"] = []
        with self.assertRaisesRegex(ValueError, "Unlisted damage"):
            migration.extract(ET.fromstring(SOURCE), plan, CAT)

    def test_rejects_wrong_catalogue_and_distortion(self):
        import copy
        plan = copy.deepcopy(PLAN)
        plan["components"][0]["catalogueId"] = "missing"
        with self.assertRaisesRegex(ValueError, "Unresolved"):
            migration.extract(ET.fromstring(SOURCE), plan, CAT)
        plan = copy.deepcopy(PLAN)
        plan["targetBounds"][2] = 60
        with self.assertRaisesRegex(ValueError, "aspect ratio"):
            migration.extract(ET.fromstring(SOURCE), plan, CAT)

    def test_round_trip_and_tampering(self):
        class Templates:
            @staticmethod
            def manifest(name):
                return {"regions": {"shipDiagram": {"bounds": [0, 0, 100, 200]}}}

            @staticmethod
            def contains(outer, inner):
                return inner[0] >= 0 and inner[1] >= 0 and inner[0]+inner[2] <= 100 and inner[1]+inner[3] <= 200

        class Composer:
            parse_svg = staticmethod(lambda path: ET.parse(path).getroot())
            catalogue = staticmethod(lambda: CAT)
            templates_module = staticmethod(lambda: Templates)
            compose = staticmethod(lambda plan: ET.Element(migration.S + "svg"))
            validate_template_sheet = staticmethod(lambda root: None)

        import copy
        with tempfile.TemporaryDirectory() as directory:
            source = pathlib.Path(directory) / "source.svg"
            source.write_text(SOURCE)
            plan = copy.deepcopy(PLAN)
            plan["templatePlan"] = {"template": "test"}
            root = migration.migrate(source, plan, Composer)
            self.assertEqual(migration.validate(root, source, Composer)["damageCells"], 1)
            migration.index(root)["scscan1"].set("width", "999")
            with self.assertRaisesRegex(ValueError, "differs from source"):
                migration.validate(root, source, Composer)

    def test_rejects_duplicate_ids_and_foreign_cells(self):
        source = ET.fromstring(SOURCE.replace('<rect id="scscan1"/>', '<rect id="scscan1"/><rect id="scscan1"/>'))
        with self.assertRaisesRegex(ValueError, "Duplicate SVG ID"):
            migration.extract(source, PLAN, CAT)
        import copy
        plan = copy.deepcopy(PLAN)
        plan["components"][0]["armour"] = ["old-title"]
        with self.assertRaisesRegex(ValueError, "Missing armour"):
            migration.extract(ET.fromstring(SOURCE), plan, CAT)


if __name__ == "__main__":
    unittest.main()
