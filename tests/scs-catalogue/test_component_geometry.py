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

class GeometryTests(unittest.TestCase):
    def setUp(self):
        self.G=C.component_geometry_module()

    def plan(self,placements,**options):
        p=json.loads((C.CAT/"templates/examples/standard-ship-plan.json").read_text())
        return {**p,"placements":placements,**options}

    def test_centres_every_row_and_preserves_cell_ids(self):
        spec={"capacity":10,"columns":4,"cellIds":["box-"+str(i) for i in range(10)]}
        result=self.G.layout(spec)
        cells=result["cells"]
        self.assertEqual(len(cells),10)
        self.assertEqual([c[0] for c in cells],spec["cellIds"])
        for row in (cells[:4],cells[4:8],cells[8:]):
            self.assertAlmostEqual((row[0][1]+row[-1][1]+row[-1][3])/2,result["width"]/2)
        self.assertEqual(len(result["edges"]),27)
        self.assertGreater(result["width"],0)
        self.assertGreater(result["height"],0)

    def test_irregular_rows_and_outline_bounds(self):
        for rows in ([1],[4,2],[2,4,1],[1,4,1,4,1],[4,4,4]):
            for shape in ("stepped","rectangular"):
                r=self.G.layout({"capacity":sum(rows),"rows":rows,"outline":shape})
                for x,y in r["outline"]:
                    self.assertTrue(0<=x<=r["width"] and 0<=y<=r["height"])
                for _,x,y,s in r["cells"]:
                    self.assertTrue(0<x<x+s<r["width"] and 0<y<y+s<r["height"])

    def test_invalid_geometry(self):
        for spec in ({}, {"capacity":0}, {"capacity":True}, {"capacity":3,"rows":[2]},
                     {"capacity":3,"rows":[3],"columns":2},
                     {"capacity":2,"cellIds":["1","1"]},
                     {"capacity":2,"cellSize":2,"padding":3},
                     {"capacity":2,"strokeWidth":4,"padding":2},
                     {"capacity":2,"cellGap":float("nan")},
                     {"capacity":2,"outline":"circle"}):
            with self.subTest(spec=spec),self.assertRaises(ValueError): self.G.layout(spec)

    def test_generated_placement_roundtrip_and_validation(self):
        p=self.plan([{"id":A,"region":"shipDiagram"},{"id":B,"region":"shipDiagram"}],
                    componentGeometry={A:{"capacity":10,"columns":4},
                                       B:{"capacity":5,"rows":[3,2]}})
        root=ET.fromstring(ET.tostring(C.compose(p)))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        groups=[n for n in root.iter() if n.get("data-component-geometry")]
        self.assertEqual(len(groups),2)
        boxes=[list(map(float,n.get("data-catalogue-box").split())) for n in groups]
        self.assertGreaterEqual(boxes[1][1],boxes[0][1]+boxes[0][3]+4)
        grid=next(n for n in groups[0].iter() if n.get("data-damage-grid"))
        grid.set("d","M0 0")
        with self.assertRaisesRegex(ValueError,"geometry differs"): C.validate_template_sheet(root)

    def test_overlap_and_per_placement_override(self):
        p=self.plan([{"id":A,"x":120,"y":300,"geometry":{"capacity":8}},
                     {"id":B,"x":121,"y":301,"geometry":{"capacity":2}}])
        with self.assertRaisesRegex(ValueError,"overlaps"): C.compose(p)
        p=self.plan([{"id":A,"region":"shipDiagram","geometry":False}],
                    componentGeometry={A:{"capacity":8}})
        root=C.compose(p)
        self.assertFalse(any(n.get("data-component-geometry") for n in root.iter()))

    def test_transform_and_bounds_tampering(self):
        root=C.compose(self.plan([{"id":A,"region":"shipDiagram","geometry":{"capacity":5}}]))
        group=next(n for n in root.iter() if n.get("data-component-geometry"))
        group.set("transform","translate(0 0)")
        with self.assertRaisesRegex(ValueError,"position differs"): C.validate_template_sheet(root)

if __name__=="__main__":
    unittest.main()
