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
B="component-raider-battlewagon-v3-2e-sf-w-02"
ARC="arc-300-060"

class MountTests(unittest.TestCase):
    def plan(self,placements,**opts):
        p=json.loads((C.CAT/"templates/examples/standard-ship-plan.json").read_text())
        return {**p,"placements":placements,**opts}

    def test_numbers_orientation_and_roundtrip(self):
        p=self.plan([{"id":A,"region":"shipDiagram","mount":{
            "arcId":ARC,"facing":60,"sourceFacing":0,"arcFollowsFacing":True}},
            {"id":B,"region":"shipDiagram","mount":{"arcId":"arc-000-120","number":1}}])
        root=ET.fromstring(ET.tostring(C.compose(p)))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        numbers=[n.get("data-mount-number") for n in root.iter() if n.get("data-mount-number")]
        self.assertEqual(numbers,["2","1"])
        arc=next(n for n in root.iter() if n.get("data-mount-arc")==ARC)
        self.assertEqual(float(arc.get("data-arc-start")),0)
        self.assertEqual(arc.get("data-arc-coverage-degrees"),"120")
        self.assertEqual(arc.get("data-arc-verified"),"false")
        self.assertTrue(any(n.get("data-arc-layer")=="grid" for n in arc.iter()))
        label=next(n for n in root.iter() if n.get("data-mount-number"))
        label.text="99"
        with self.assertRaisesRegex(ValueError,"assembly differs"): C.validate_template_sheet(root)

    def test_missing_arc_duplicate_numbers_and_facing(self):
        for mounts in ([{},{"arcId":ARC}],
                       [{"arcId":ARC,"number":2},{"arcId":ARC,"number":2}],
                       [{"arcId":ARC,"facing":90},{"arcId":ARC}],
                       [{"arcId":ARC,"numberPosition":[0,0]},{"arcId":ARC}]):
            p=self.plan([{"id":cid,"region":"shipDiagram","mount":m}
                         for cid,m in zip((A,B),mounts)])
            with self.subTest(mounts=mounts),self.assertRaises(ValueError): C.compose(p)

    def test_generated_geometry_is_rejected_and_vector_overlap_checked(self):
        p=self.plan([{"id":A,"region":"shipDiagram","geometry":{"capacity":5},
                      "mount":{"arcId":ARC}}])
        with self.assertRaisesRegex(ValueError,"geometry is disabled"): C.compose(p)
        del p["placements"][0]["geometry"]
        p["placements"].append({"id":B,"mount":{"arcId":ARC},"x":121,"y":301})
        p["placements"][0].pop("region")
        p["placements"][0].update(x=120,y=300)
        with self.assertRaisesRegex(ValueError,"overlaps"): C.compose(p)

    def test_configuration_and_clean_source_selection(self):
        p=self.plan([{"id":A,"region":"shipDiagram"},{"id":B,"region":"shipDiagram"}],
                    weaponMountAssembly={"enabled":True,"defaults":{"arcId":ARC}})
        root=C.compose(p)
        self.assertEqual(sum(bool(n.get("data-mount-assembly")) for n in root.iter()),2)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        p["placements"][0]["mount"]={"arcId":ARC,"artwork":{"elements":["not-source"],"box":[0,0,1,1]}}
        with self.assertRaisesRegex(ValueError,"reviewed catalogue component vectors"): C.compose(p)
        root=C.compose(self.plan([{"id":A,"region":"shipDiagram"}]))
        self.assertFalse(any(n.get("data-mount-assembly") for n in root.iter()))

    def test_mount_source_typography_and_arc_size(self):
        p=self.plan([{"id":A,"region":"shipDiagram","mount":{"arcId":ARC}}])
        root=C.compose(p)
        label=next(n for n in root.iter() if n.get("data-mount-number"))
        arc=next(n for n in root.iter() if n.get("data-mount-arc"))
        self.assertEqual(label.get("font-family"),"Omni Black")
        self.assertEqual(float(label.get("font-size")),11.25)
        self.assertIn("scale(1)",arc.get("transform"))
        self.assertTrue(any(n.get("data-arc-layer")=="grid" for n in arc.iter()))

    def test_arc_rotation_does_not_resize_grid_or_coverage(self):
        wm=C.weapon_mounts_module()
        box=[0,0,10,20]
        a=wm.layout({"number":1,"arcId":ARC},box,C.catalogue(),C.arc_metadata,C.templates_module().text_width)
        b=wm.layout({"number":1,"arcId":ARC,"arcRotation":37},box,C.catalogue(),C.arc_metadata,C.templates_module().text_width)
        self.assertEqual(a["bounds"],b["bounds"])
        self.assertEqual(a["bearings"],b["bearings"])
        self.assertEqual(b["arcRotation"],37)

if __name__=="__main__":
    unittest.main()
