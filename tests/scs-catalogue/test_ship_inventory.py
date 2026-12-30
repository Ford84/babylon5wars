import copy
import importlib.util
import json
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

class InventoryTests(unittest.TestCase):
    def plan(self):
        record=json.loads((ROOT/"tests/scs-catalogue/fixtures/battlewagon-sheet-data.json").read_text())
        sections=("forward","port","starboard","aft","primary")
        record["inventory"]={
            "id":"example",
            "systems":[{"id":"sensors","kind":"sensor","section":"primary"},
                       {"id":"jump","kind":"jump-engine","section":"primary"},
                       {"id":"w1","kind":"weapon","section":"forward"},
                       {"id":"w2","kind":"weapon","section":"aft"},
                       {"id":"structure","kind":"structure","section":"primary"}],
            "weaponMounts":[{"id":"w1","weaponId":"medium-laser-cannon"},
                            {"id":"w2","weaponId":"medium-laser-cannon"}],
            "hitCharts":{s:[[1,5,"sensors"],[6,10,"jump_engine"],[11,15,"laser"],[16,20,"structure"]]
                         for s in sections},
            "hitLocationOverrides":{s:{"jump_engine":["jump"],"laser":["w1","w2"]} for s in sections}}
        return {"template":"standard-ship","shipData":{"record":record},
                "inventoryLayout":{"requireRouting":True}}

    def test_full_inventory_drives_key_and_exact_charts(self):
        p=self.plan()
        root=ET.fromstring(ET.tostring(C.compose(p)))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        key=next(n for n in root.iter() if n.get("data-component-key-data"))
        self.assertEqual([i["identity"] for i in json.loads(key.text)],
                         ["system:sensor","system:jump-engine","weapon:medium-laser-cannon"])
        chart=next(n for n in root.iter() if n.get("data-hit-chart-data"))
        self.assertEqual(json.loads(chart.text)["hitCharts"],p["shipData"]["record"]["inventory"]["hitCharts"])
        key.text=key.text.replace("Sensors","Changed")
        with self.assertRaisesRegex(ValueError,"identities differ"): C.validate_template_sheet(root)

    def test_unresolved_routes_and_invalid_mounts(self):
        p=self.plan()
        for table in p["shipData"]["record"]["inventory"]["hitLocationOverrides"].values(): table["laser"]=["w1"]
        with self.assertRaisesRegex(ValueError,"No hit route.*w2"): C.compose(p)
        p=self.plan()
        p["shipData"]["record"]["inventory"]["weaponMounts"][0]["id"]="missing"
        with self.assertRaisesRegex(ValueError,"mount has no system|Missing inventory weapon"): C.compose(p)

    def test_missing_artwork_and_explicit_mapping(self):
        p=self.plan()
        p["shipData"]["record"]["inventory"]["systems"][0]["kind"]="unlisted-system"
        with self.assertRaisesRegex(ValueError,"No catalogue component"): C.compose(p)
        sensor=next(e["id"] for e in C.catalogue().values()
                    if (C.critical_link(e) or {}).get("systemKind")=="sensor")
        p["inventoryLayout"]["componentMap"]={"sensors":sensor}
        p["componentKey"]={"icons":{"sensors":"sensor"}}
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])

    def test_chart_and_metadata_tampering(self):
        root=C.compose(self.plan())
        meta=next(n for n in root.iter() if n.get("data-ship-inventory"))
        root.remove(meta)
        with self.assertRaisesRegex(ValueError,"inventory metadata"): C.validate_template_sheet(root)
        root=C.compose(self.plan())
        chart=next(n for n in root.iter() if n.get("data-hit-chart-data"))
        data=json.loads(chart.text);data["source"]="changed";chart.text=json.dumps(data)
        with self.assertRaises(ValueError): C.validate_template_sheet(root)

    def test_proposals_are_explicit_and_not_source_ranges(self):
        p=self.plan()
        inv=p["shipData"]["record"]["inventory"]
        for s in inv["systems"]:
            s["hitSections"]=["forward","side","aft","primary"]
        p["inventoryLayout"]["proposeCharts"]={s:{"fromSystems":True}
            for s in ("forward","port","starboard","aft","primary")}
        p["inventoryLayout"]["requireRouting"]=False
        root=C.compose(p)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        chart=next(n for n in root.iter() if n.get("data-hit-chart-data"))
        self.assertEqual(set(json.loads(chart.text)["basis"].values()),{"weighted-proposal"})

    def test_opt_out_and_missing_charts(self):
        p=self.plan()
        p["inventoryLayout"]={"enabled":False}
        root=C.compose(p)
        self.assertIsNone(root.get("data-ship-inventory-version"))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        p=self.plan()
        p["shipData"]["record"]["inventory"]["hitCharts"]=None
        with self.assertRaisesRegex(ValueError,"requires charts"): C.compose(p)
        p["inventoryLayout"]={}
        self.assertIn("No hit charts supplied for ship inventory",
                      C.validate_template_sheet(C.compose(p))["inventoryWarnings"])

if __name__=="__main__": unittest.main()
