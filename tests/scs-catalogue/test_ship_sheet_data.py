import importlib.util
import json
import pathlib
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

class ShipSheetTests(unittest.TestCase):
    def record(self):
        return json.loads((ROOT/"tests/scs-catalogue/fixtures/battlewagon-sheet-data.json").read_text())

    def plan(self):
        return {"template":"standard-ship","shipData":{"record":self.record()},
                "sensorPanel":{"defensiveEW":2,"targets":[{"target":"1","offensiveEW":3}]}}

    def test_reviewed_hull_header_tables_and_sensor_panel(self):
        root=ET.fromstring(ET.tostring(C.compose(self.plan())))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        slots={n.get("data-slot"):"".join(n.itertext()) for n in root.iter() if n.get("data-slot")}
        self.assertEqual(slots["shipName"],"Raider Battlewagon")
        self.assertEqual(slots["shipClass"],"Class: Capital Ship")
        self.assertEqual(slots["turnCost"],"Turn Cost: 4/3 Speed")
        self.assertEqual(slots["forwardAftDefense"],"Fwd/Aft Defense: 14")
        table=next(n for n in root.iter() if n.get("data-slot")=="turnCostTable")
        self.assertEqual([int(n.text) for n in table if n.get("data-column") is not None],
                         [2,3,4,6,7,8,10,11,12,14,15,16])
        panel=next(n for n in root.iter() if n.get("data-generated-sensor-panel"))
        self.assertEqual([n.text for n in panel],["SR 6","2","1","3"])
        panel[0].text="SR 9"
        with self.assertRaisesRegex(ValueError,"sensor panel differs"): C.validate_template_sheet(root)

    def test_ratio_generation_and_printed_discrepancy(self):
        p=self.plan();r=p["shipData"]["record"]
        r.pop("turnCost");r.pop("turnDelay")
        root=C.compose(p)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        p=self.plan();p["shipData"]["record"]["turnCost"][0]=7
        result=C.validate_template_sheet(C.compose(p))
        self.assertIn("turnCost printed table differs from ratio",result["shipDataWarnings"])
        p["shipData"]["movementBasis"]="ratios"
        root=C.compose(p)
        table=next(n for n in root.iter() if n.get("data-slot")=="turnCostTable")
        self.assertEqual(next(n for n in table if n.get("data-column")=="0").text,"2")

    def test_conflicts_missing_and_explicit_overrides(self):
        p=self.plan();p["templateFields"]={"shipName":"Other"}
        with self.assertRaisesRegex(ValueError,"Conflicting ship data"): C.compose(p)
        p["shipData"]["fieldOverrides"]={"shipName":"Other"}
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])
        p=self.plan();p["shipData"]["record"].pop("rammingFactor")
        with self.assertRaisesRegex(ValueError,"Missing required"): C.compose(p)
        p["templateFields"]={"rammingFactor":100}
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])

    def test_sensor_budget_and_limits(self):
        for panel in ({"defensiveEW":7},{"targets":[{"target":"1","offensiveEW":7}]},
                      {"targets":[{"target":"1","offensiveEW":1}]*2},
                      {"targets":[{"target":"W"*40,"offensiveEW":1}]},
                      {"targets":[{"target":str(i),"offensiveEW":0} for i in range(7)]}):
            p=self.plan();p["sensorPanel"]=panel
            with self.subTest(panel=panel),self.assertRaises(ValueError): C.compose(p)
        p=self.plan();p["sensorPanel"]={"defensiveEW":7,"extraEW":1}
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])

    def test_grid_and_header_tampering(self):
        root=C.compose(self.plan())
        grid=next(n for n in root.iter() if n.get("id")=="scscan1410")
        grid.set("d","M0 0")
        with self.assertRaisesRegex(ValueError,"Sensor panel grid"): C.validate_template_sheet(root)
        root=C.compose(self.plan())
        slot=next(n for n in root.iter() if n.get("data-slot")=="shipName")
        slot.find(C.S+"tspan").text="Changed"
        with self.assertRaisesRegex(ValueError,"ship field differs"): C.validate_template_sheet(root)

    def test_divisor_and_printed_cells_resolve_only_unique_ratios(self):
        p=self.plan();r=p["shipData"]["record"]
        del r["turnCostRatio"]
        r["turnCostDivisor"]=3
        root=C.compose(p)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        slot=next(n for n in root.iter() if n.get("data-slot")=="turnCost")
        self.assertEqual("".join(slot.itertext()),"Turn Cost: 4/3 Speed")
        r["turnCostDivisor"]=100
        with self.assertRaisesRegex(ValueError,"Missing required"): C.compose(p)

    def test_registry_bridge(self):
        class Result:
            returncode=0
            stdout=json.dumps(self.record())
            stderr=""
        p=self.plan();p["shipData"]={"registryId":"raider-battlewagon-v3-2e-sf"}
        with patch.object(C.ship_sheet_module().subprocess,"run",return_value=Result()) as run:
            self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])
            self.assertEqual(run.call_args.args[0][-1],"raider-battlewagon-v3-2e-sf")

if __name__=="__main__":
    unittest.main()
