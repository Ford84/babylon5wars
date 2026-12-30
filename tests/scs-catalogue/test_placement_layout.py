import importlib.util
import json
import pathlib
import unittest
import xml.etree.ElementTree as ET
from unittest.mock import patch

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
P=C.placement_layout_module()
A="component-raider-battlewagon-v3-2e-sf-w-01"
B="component-raider-battlewagon-v3-2e-sf-w-02"

class PlacementTests(unittest.TestCase):
    def plan(self):
        return json.loads((C.CAT/"templates/examples/automatic-placement.json").read_text())

    def test_wedge_wrap_and_full_circle(self):
        cfg=P.config({"hullBounds":[0,0,100,100]}, {"shipDiagram":[0,0,100,100]})
        arc={"start":300,"coverageDegrees":120}
        g=P.guide(cfg,"forward",arc,0)
        self.assertTrue(P.permitted(g,(50,10)))
        self.assertFalse(P.permitted(g,(5,30)))
        full=P.guide(cfg,"aft",{"start":0,"coverageDegrees":360},0)
        self.assertTrue(P.permitted(full,(50,95)))
        with self.assertRaisesRegex(ValueError,"no common"):
            P.guide(cfg,"aft",arc,0)

    def test_rotation_and_custom_section(self):
        cfg=P.config({"hullBounds":[0,0,100,100],"sections":{"port":[0,0,50,100]}},
                     {"shipDiagram":[0,0,100,100]})
        g=P.guide(cfg,"port",{"start":300,"coverageDegrees":120},-90)
        self.assertTrue(P.permitted(g,(10,50)))
        self.assertFalse(P.permitted(g,(90,50)))

    def test_roundtrip_clearance_and_artwork(self):
        p=self.plan()
        p["placementLayout"]["showGuides"]=True
        root=ET.fromstring(ET.tostring(C.compose(p)))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        guides=next(n for n in root.iter() if n.get("data-placement-guides"))
        self.assertNotEqual(guides.get("display"),"none")
        self.assertEqual(len([n for n in root.iter() if n.get("data-auto-placement")]),3)
        next(n for n in guides.iter() if n.tag==C.S+"polygon").set("fill","red")
        with self.assertRaisesRegex(ValueError,"artwork differs"):
            C.validate_template_sheet(root)

    def test_manual_positions_reserved_even_when_later(self):
        p=self.plan()
        root=C.compose(p)
        first=next(n for n in root.iter() if n.get("data-catalogue-index")=="0")
        x,y,_,_=map(float,first.get("data-catalogue-box").split())
        p["placements"][1].update(x=x,y=y)
        p["placements"][1].pop("region",None)
        root=C.compose(p)
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        first=next(n for n in root.iter() if n.get("data-catalogue-index")=="0")
        self.assertNotEqual(tuple(map(float,first.get("data-catalogue-box").split()))[:2],(x,y))

    def test_source_evidence_and_assignment_override(self):
        p=self.plan()
        p["placements"]=p["placements"][:1]
        item=p["placements"][0]
        item.pop("section");item["mount"]={}
        with patch.object(C,"source_placement",return_value={"section":"forward",
                "arc":{"start":300,"end":60,"coverageDegrees":120}}) as source:
            self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])
            self.assertTrue(source.called)
            self.assertEqual(source.call_args.args,("raider-battlewagon-v3-2e-sf","w_01"))
        p["placementLayout"]["assignments"]={A:{"section":"forward","arcId":"arc-300-060"}}
        with patch.object(C,"source_placement",side_effect=AssertionError("unexpected lookup")):
            self.assertTrue(C.validate_template_sheet(C.compose(p))["valid"])

    def test_missing_or_conflicting_evidence(self):
        p=self.plan()
        p["placements"][0]["placementArc"]="arc-060-180"
        with self.assertRaisesRegex(ValueError,"differs from mount"): C.compose(p)
        p=self.plan()
        p["placements"][0]["placementArcRotation"]="bad"
        with self.assertRaisesRegex(ValueError,"arc rotation"): C.compose(p)
        p=self.plan()
        p["placements"][0].pop("section")
        with patch.object(C,"source_placement",return_value={"section":None,"arc":None}):
            with self.assertRaisesRegex(ValueError,"section is required"): C.compose(p)

    def test_no_room_and_invalid_bounds_fail(self):
        p=self.plan();p["occupied"]=[[220,270,250,450]]
        with self.assertRaisesRegex(ValueError,"No clear placement"): C.compose(p)
        p=self.plan();p["placementLayout"]["hullBounds"]=[0,0,100,100]
        with self.assertRaisesRegex(ValueError,"outside diagram"): C.compose(p)

    def test_legacy_and_disabled_layout(self):
        p=self.plan()
        p.pop("placementLayout")
        for item in p["placements"]: item.update(x=240+70*p["placements"].index(item),y=320)
        root=C.compose(p)
        self.assertFalse(any(n.get("data-auto-placement") for n in root.iter()))
        p=self.plan();p["placementLayout"]["enabled"]=False
        for item in p["placements"]: item.update(x=240+70*p["placements"].index(item),y=320)
        root=C.compose(p)
        self.assertFalse(any(n.get("data-auto-placement") for n in root.iter()))

if __name__=="__main__": unittest.main()
