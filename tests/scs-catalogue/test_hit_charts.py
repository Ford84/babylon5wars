import importlib.util
import json
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT=pathlib.Path(__file__).resolve().parents[2]
def module(name,path):
    spec=importlib.util.spec_from_file_location(name,ROOT/path)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    return m

C=module("composer","scripts/scs-catalogue/compose.py")
H=C.hit_charts_module()
EXAMPLE=ROOT/"assets/scs-catalogue/templates/examples/custom-hit-charts.json"

class HitCharts(unittest.TestCase):
    def plan(self): return json.loads(EXAMPLE.read_text())

    def test_weighted_sections_and_custom_system(self):
        plan=self.plan()["hitChartPlan"]
        result=H.generate(plan)
        self.assertFalse(result["verified"])
        self.assertEqual(result["hitCharts"]["forward"][-1],[19,20,"primary"])
        self.assertEqual(result["hitCharts"]["port"],result["hitCharts"]["starboard"])
        self.assertTrue(any(r[2]=="custom_lab" for r in result["hitCharts"]["primary"]))
        self.assertNotEqual(result["hitCharts"]["primary"][-1][2],"primary")
        plan["systems"].append({"id":"custom","label":"Custom System","sections":["primary"],"weight":2})
        self.assertTrue(any(r[2]=="custom" for r in H.generate(plan)["hitCharts"]["primary"]))

    def test_exact_ranges_and_nonstandard_tail(self):
        rows=[[1,18,"structure"],[19,19,"reactor"],[20,20,"command"]]
        p={"labels":{"structure":"Structure","reactor":"Reactor","command":"C & C"},
           "charts":{k:{"rows":rows} for k in ("forward","side","aft","primary")}}
        result=H.generate(p)
        self.assertEqual(result["hitCharts"]["forward"],rows)
        self.assertEqual(result["basis"]["primary"],"source-ranges")
        with self.assertRaises(ValueError): H.check_rows([[1,18,"a"],[20,20,"b"]])
        with self.assertRaises(ValueError): H.allocate([{"id":"a","weight":0}],[])
        with self.assertRaises(ValueError): H.allocate([{"id":"a"}],[[1,5,"x"],[4,6,"y"]])

    def test_layout_roundtrip_and_tampering(self):
        root=C.compose(self.plan())
        root=ET.fromstring(ET.tostring(root))
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        group=next(n for n in root.iter() if n.get("data-generated-hit-charts"))
        row=next(n for n in group.iter() if n.get("data-hit-range"))
        row.find(C.S+"tspan").text="Changed"
        with self.assertRaisesRegex(ValueError,"artwork differs"): C.validate_template_sheet(root)

    def test_asymmetric_sides_and_expansion(self):
        p=self.plan()
        spec=p["hitChartPlan"]
        del spec["charts"]["side"]
        spec["charts"]["port"]={"preset":"section","fromSystems":True}
        spec["charts"]["starboard"]={"preset":"section","allocate":[{"id":"side_structure"}]}
        root=C.compose(p)
        headings={n.get("data-hit-heading") for n in root.iter() if n.get("data-hit-heading")}
        self.assertEqual(headings,{"forward","port","starboard","aft","primary"})
        self.assertTrue(C.validate_template_sheet(ET.fromstring(ET.tostring(root)))["valid"])
        bounds=next(n.get("data-hit-chart-bounds") for n in root.iter() if n.get("data-generated-hit-charts"))
        self.assertGreater(float(bounds.split()[3]),196)

    def test_invalid_or_overflowing_layout(self):
        p=self.plan();p["templateFields"]["forwardHits1"]="1: X"
        with self.assertRaisesRegex(ValueError,"manual chart"): C.compose(p)
        p=self.plan();p["hitChartPlan"]["systems"][0]["label"]="A"*100
        with self.assertRaisesRegex(ValueError,"printed column"): C.compose(p)
        p=self.plan();p["hitChartPlan"]["systems"][0]["id"]="primary_structure"
        with self.assertRaises(ValueError): C.compose(p)
        p=self.plan();p["hitChartPlan"]["charts"]["primary"]={"allocate":[{"id":"sensors"}],"preset":"section"}
        with self.assertRaises(ValueError): C.compose(p)

    def test_registered_battlewagon_ranges_render_without_reallocation(self):
        plan=json.loads((EXAMPLE.parent/"battlewagon-hit-charts.json").read_text())
        result=H.generate(plan)
        self.assertEqual(result["hitCharts"]["forward"][-1],[19,20,"primary"])
        self.assertEqual(result["hitCharts"]["primary"][-1],[20,20,"command"])
        sheet=self.plan();sheet["hitChartPlan"]=plan
        root=C.compose(sheet)
        self.assertTrue(C.validate_template_sheet(ET.fromstring(ET.tostring(root)))["valid"])

    def test_excess_rows_rejected(self):
        p=self.plan()
        labels={str(i):"System "+str(i) for i in range(20)}
        rows=[[i+1,i+1,str(i)] for i in range(20)]
        p["hitChartPlan"]={"labels":labels,"charts":{k:{"rows":rows} for k in ("forward","side","aft","primary")}}
        with self.assertRaisesRegex(ValueError,"exceed the available"): C.compose(p)

    def test_minimum_roll_and_fixed_internal_range(self):
        rows=H.allocate([{"id":"a","weight":1000},{"id":"b","weight":1}],[[8,9,"fixed"]])
        H.check_rows(rows)
        self.assertIn("b",[r[2] for r in rows])
        self.assertIn([8,9,"fixed"],rows)

if __name__=="__main__": unittest.main()
