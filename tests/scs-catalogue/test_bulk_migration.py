import importlib.util
import json
import sys
from pathlib import Path
import unittest
import zipfile

ROOT=Path(__file__).resolve().parents[2]
DIR=ROOT/"docs/scs-sheet-migration/stage-5"
sys.path.insert(0,str(ROOT/"scripts/scs-catalogue"))


def load(name, path):
    spec=importlib.util.spec_from_file_location(name,ROOT/path)
    obj=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(obj)
    return obj


bulk=load("bulk","scripts/scs-catalogue/migrate-bulk-sheets.py")
systems=load("systems","scripts/scs-catalogue/migrate-bulk-systems.py")


class BulkMigrationTests(unittest.TestCase):
    def test_cell_properties_are_lossless_and_protected(self):
        source={"id":"engine","kind":"engine","section":"aft","armour":2,"boxes":2,
                "rows":[2],"damageBoxes":[{"id":"engine:1","rect":[0,0,6.75,6.75],"value":2},
                                          {"id":"engine:2","rect":[6.75,0,13.5,6.75]}]}
        item=bulk.compact.compact_system(source)
        self.assertEqual(bulk.compact.expand_system(item),source)
        item["grid"]["cellProperties"]["0"]["id"]="other"
        with self.assertRaises(ValueError): bulk.compact.expand_system(item)

    def test_source_ids_follow_catalogue_convention(self):
        data=b'<svg xmlns="http://www.w3.org/2000/svg"><g><path d="M0 0L1 1"/></g></svg>'
        root,leaves=bulk.source_tree(data)
        self.assertEqual(root[0].get("id"),"scscan0")
        self.assertEqual(leaves[0].get("id"),"scscan1")

    def test_display_copy_does_not_change_recorded_charts(self):
        source={"id":"test","hitCharts":{"primary":[[1,20,"engine"]]}}
        view,notes,_=bulk.display_record(source)
        self.assertNotIn("forward",source["hitCharts"])
        self.assertEqual(view["hitCharts"]["forward"],[[1,20,"not_recorded"]])
        self.assertTrue(any("Unrecorded hit charts" in n for n in notes))

    def test_review_archive_matches_report(self):
        report=json.loads((DIR/"build-report.json").read_text())
        plans=json.loads((DIR/"sheet-plans.json").read_text())
        self.assertEqual(len(report["built"])+len(report["exceptions"]),len(plans["sheets"]))
        with zipfile.ZipFile(DIR/"review-sheets.zip") as z:
            self.assertEqual(set(z.namelist()),{r["hullId"]+".svg" for r in report["built"]})
            for item in report["built"]:
                self.assertEqual(bulk.sha(z.read(item["hullId"]+".svg")),item["svgSha256"])

    def test_compact_manifest_matches_registered_modules(self):
        manifest=json.loads((DIR/"manifest.json").read_text())
        result=systems.run("verify",manifest)
        self.assertEqual(result["modules"],len(manifest["modules"]))
        self.assertEqual(result["systems"],result["regularGrids"]+result["explicitGrids"])


if __name__=="__main__": unittest.main()
