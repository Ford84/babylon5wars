import importlib.util
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
def module(name,path):
    spec=importlib.util.spec_from_file_location(name,ROOT/path)
    m=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m

C=module("composer","scripts/scs-catalogue/compose.py")
T=C.templates_module()

class SheetTemplates(unittest.TestCase):
    def plan(self):
        import json
        return json.loads((T.TEMPLATES/"examples/standard-ship-plan.json").read_text()) | {"placements":[]}

    def test_shell_and_fields(self):
        root=C.compose(self.plan())
        self.assertEqual(root.get("data-template-id"),"standard-ship")
        slots={n.get("data-slot"):n for n in root.iter() if n.get("data-slot")}
        self.assertEqual("".join(slots["shipName"].itertext()),"Template Demonstration")
        self.assertEqual("".join(slots["inService"].itertext()),"In Service: 2258")
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        builder=module("builder","scripts/scs-catalogue/build-sheet-template.py")
        m=T.manifest("standard-ship")
        self.assertEqual(builder.build(m),(T.TEMPLATES/m["shell"]).read_bytes())

    def test_reject_invalid_fields_and_configuration(self):
        for fields in ({},{**self.plan()["templateFields"],"shipName":"X"*200},
                       {**self.plan()["templateFields"],"shipName":"X\nY"},
                       {**self.plan()["templateFields"],"bogus":"Y"}):
            with self.assertRaises(ValueError): C.compose({"template":"standard-ship","templateFields":fields})
        with self.assertRaises(ValueError): C.compose(self.plan(),base="base.svg")
        with self.assertRaises(ValueError): T.manifest("../standard-ship")
        with self.assertRaises(ValueError): C.compose(self.plan(),template="other")

    def test_named_placement_and_card_deduplication(self):
        p=self.plan()
        stem="component-raider-battlewagon-v3-2e-sf-w-"
        p["placements"]=[{"id":stem+i,"region":"shipDiagram"} for i in ("01","02","03")]
        root=C.compose(p)
        groups=[n for n in root.iter() if n.get("data-catalogue-id")]
        cards=[n for n in groups if n.get("data-catalogue-kind")=="weapon-card"]
        self.assertEqual(len(cards),2)
        self.assertEqual(len({n.get("data-weapon-id") for n in cards}),2)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        self.assertNotEqual(groups[0].get("data-catalogue-box"),groups[1].get("data-catalogue-box"))
        root.append(ET.fromstring(ET.tostring(cards[0])))
        with self.assertRaises(ValueError): C.validate_template_sheet(root)

    def test_protected_areas_and_overflow(self):
        for placement in [
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","region":"header"},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","region":"missing"},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","region":"legend","x":0,"y":0},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","x":215,"y":40},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","region":"shipDiagram","x":500,"y":300},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","region":"shipDiagram","x":200},
            {"id":"component-raider-battlewagon-v3-2e-sf-w-01","x":510,"y":300},
        ]:
            p=self.plan();p["placements"]=[placement]
            with self.assertRaises(ValueError,msg=str(placement)): C.compose(p)

    def test_table_columns_are_fixed_and_checked(self):
        root=C.compose(self.plan())
        table=next(n for n in root.iter() if n.get("data-slot")=="speedTable")
        cells=[n for n in table if n.get("data-column") is not None]
        self.assertEqual(len(cells),12)
        self.assertEqual([n.text for n in cells],[str(n) for n in range(1,13)])
        self.assertEqual(len({n.get("x") for n in cells}),12)
        for value in ([1,2],"1 2 3",[100000]*12):
            p=self.plan();p["templateFields"]["speedTable"]=value
            with self.assertRaises(ValueError): C.compose(p)

    def test_incomplete_draft_is_explicit(self):
        root=C.compose({"template":"standard-ship","allowIncompleteTemplate":True})
        self.assertEqual(root.get("data-template-incomplete"),"true")
        with self.assertRaises(ValueError): C.validate_template_sheet(root)

if __name__=="__main__":
    unittest.main()
