import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT/"scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)


class ArtworkSizeTests(unittest.TestCase):
    def test_shared_components_resize_and_validate(self):
        for key in ("kind:reactor", "weapon:heavy-interceptor-battery"):
            plan = json.loads((C.CAT/"templates/examples/standard-ship-plan.json").read_text())
            plan.pop("componentGeometry", None)
            plan["placements"] = [{"id":key, "region":"shipDiagram",
                                   "artworkSize":{"width":35,"height":28}}]
            sheet = C.compose(plan)
            self.assertTrue(C.validate_template_sheet(ET.fromstring(ET.tostring(sheet)))["valid"])
            node = next(n for n in sheet.iter() if n.get("data-artwork-size"))
            self.assertEqual(json.loads(node.get("data-artwork-size")), {"width":35,"height":28})
            self.assertEqual(list(map(float,node.get("data-catalogue-box").split()))[2:], [35,28])
            node.set("data-artwork-size", '{"width":36,"height":28}')
            with self.assertRaises(ValueError):
                C.validate_template_sheet(sheet)

    def test_invalid_dimensions(self):
        for size in ({}, {"width":0,"height":2}, {"width":True,"height":2},
                     {"width":float("inf"),"height":2}):
            with self.assertRaises(ValueError):
                C.artwork_dimensions({"viewBox":[0,0,10,10]},size)
