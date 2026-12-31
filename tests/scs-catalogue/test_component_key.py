import importlib.util
import json
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
A="component-death-four-horsemen-draft-w-02"
B="component-death-four-horsemen-draft-w-03"
D="component-civilian-freedom-station-2258-w-01"

class ComponentKeyTests(unittest.TestCase):
    def plan(self,**kwargs):
        p=json.loads((C.templates_module().TEMPLATES/"examples/standard-ship-plan.json").read_text())
        p.update(kwargs)
        return p

    def test_distinct_rows_source_art_and_frame(self):
        root=C.compose(self.plan(componentKey={"items":[A,B,D]}))
        key=next(n for n in root.iter() if n.get("data-generated-component-key"))
        rows=[n for n in key if n.get("data-key-identity")]
        self.assertEqual(len(rows),2)
        self.assertEqual([n.get("data-key-icon") for n in rows],["weapon:medium-pulse-cannon","weapon:medium-laser-cannon"])
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        frame=next(n for n in root.iter() if n.get("id")=="scscan1490")
        self.assertIn("V205.873",frame.get("d"))
        rows[0].find(C.S+"text").text="Changed"
        with self.assertRaisesRegex(ValueError,"artwork"):
            C.validate_template_sheet(root)

    def test_auto_and_overrides(self):
        ck=C.component_key_module()
        entries=C.catalogue()
        p={"placements":[{"id":A},{"id":B},{"id":D}],
           "componentKey":{"labels":{"weapon:medium-pulse-cannon":"Pulse"}}}
        items=ck.resolve(p,entries,C.critical_link,C.weapon_records())
        self.assertEqual(len(items),2)
        self.assertEqual(items[0]["label"],"Pulse")
        p["componentKey"]["exclude"]=["weapon:medium-pulse-cannon"]
        self.assertEqual(len(ck.resolve(p,entries,C.critical_link,C.weapon_records())),1)

    def test_limits_and_disabled(self):
        with self.assertRaisesRegex(ValueError,"too wide"):
            C.compose(self.plan(componentKey={"items":[A],"labels":{A:"W"*80}}))
        with self.assertRaisesRegex(ValueError,"Unknown component key icon"):
            C.compose(self.plan(componentKey={"items":[A],"icons":{A:"missing"}}))
        root=C.compose(self.plan(componentKey=False))
        self.assertEqual(root.get("data-component-key-version"),"0")
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        ck=C.component_key_module()
        layout=C.templates_module().manifest("standard-ship")
        with self.assertRaisesRegex(ValueError,"page height"):
            ck.render(C.templates_module().shell(layout),[{}]*20,layout,{},None,None,None)

if __name__=="__main__":
    unittest.main()
