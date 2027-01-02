import importlib.util
import json
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
A="component-raider-battlewagon-v3-2e-sf-w-01"

class ArmourTests(unittest.TestCase):
    def plan(self):
        return json.loads((C.CAT/"templates/examples/armour-placement.json").read_text())

    def test_facing_and_component_markers_roundtrip(self):
        root=ET.fromstring(ET.tostring(C.compose(self.plan())))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        markers=[n for n in root.iter() if n.get("data-armour-id")]
        self.assertEqual(len(markers),7)
        self.assertEqual({n.get("data-armour-facing") for n in markers},
                         {"forward","port","starboard","aft","primary"})
        self.assertEqual(sum(n.get("data-armour-target")=="placement:0" for n in markers),1)
        markers[0].find(C.S+"text").text="99"
        with self.assertRaisesRegex(ValueError,"armour differs"): C.validate_template_sheet(root)

    def test_missing_facings_and_bad_values(self):
        for change in ({"facings":{"forward":4}},
                       {"facings":{"forward":-1},"requiredFacings":["forward"]},
                       {"facings":{"forward":True},"requiredFacings":["forward"]},
                       {"components":[{"placement":100,"facing":"forward","value":2}]},
                       {"components":[{"placement":0,"facing":"bow","value":2}]}):
            p=self.plan();p["armourPlan"].update(change)
            with self.subTest(change=change),self.assertRaises(ValueError): C.compose(p)

    def test_no_space_and_wrong_facing(self):
        p=self.plan()
        p["armourPlan"]["positions"]={"forward":[320,640]}
        with self.assertRaisesRegex(ValueError,"No clear armour position"): C.compose(p)
        p=self.plan()
        p["armourPlan"]["positions"]={"forward":[250,400],"port":[250,400]}
        with self.assertRaisesRegex(ValueError,"No clear armour position"): C.compose(p)

    def test_existing_art_requires_review_and_clean_mounts_work(self):
        p=self.plan()
        del p["placements"][0]["armourClean"]
        with self.assertRaisesRegex(ValueError,"clean artwork"): C.compose(p)
        p["placements"][0]["armourClean"]=True
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])
        del p["placements"][0]["armourClean"]
        p["placements"][0]["mount"]={"arcId":"arc-300-060"}
        self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])

    def test_armour_uses_source_typography(self):
        root=C.compose(self.plan())
        labels=[n.find(C.S+"text") for n in root.iter() if n.get("data-armour-id")]
        self.assertTrue(labels)
        for label in labels:
            self.assertEqual(label.get("font-family"),"Engravers Gothic BT")
            self.assertLessEqual(float(label.get("font-size")),8.44)

    def test_marker_shapes_and_two_digit_values(self):
        p=self.plan()
        p["armourPlan"].update(shape="diamond",radius=9)
        p["armourPlan"]["facings"]["forward"]=12
        root=C.compose(p)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        marker=next(n for n in root.iter() if n.get("data-armour-id")=="hull-forward")
        self.assertIsNotNone(marker.find(C.S+"path"))
        self.assertEqual(marker.find(C.S+"text").text,"12")

    def test_deleted_group_is_detected(self):
        root=C.compose(self.plan())
        group=next(n for n in root if n.get("data-generated-armour"))
        root.remove(group)
        with self.assertRaisesRegex(ValueError,"armour metadata"): C.validate_template_sheet(root)

if __name__=="__main__":
    unittest.main()
