import importlib.util
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("hangar_size", ROOT/"scripts/scs-catalogue/size-hangar-icon.py")
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)


class HangarSizeTests(unittest.TestCase):
    def test_width_changes_without_changing_source(self):
        svg = ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 20 30 12"><path d="M10 20H40"/></svg>')
        result = M.size_hangar(svg, 6, 2)
        self.assertEqual(list(map(float, result.get("viewBox").split())), [-20, 20, 90, 12])
        self.assertEqual(svg.get("viewBox"), "10 20 30 12")
        self.assertEqual(next(result.iter(M.S+"path")).get("d"), "M10 20H40")

    def test_invalid_rates(self):
        svg = ET.fromstring('<svg viewBox="0 0 10 10"/>')
        for value in (0, -1, float("nan"), float("inf"), True):
            with self.assertRaises(ValueError):
                M.size_hangar(svg, value, 1)

    def test_composer_uses_launch_rate_and_validates(self):
        import json
        spec = importlib.util.spec_from_file_location("composer", ROOT/"scripts/scs-catalogue/compose.py")
        composer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(composer)
        plan = json.loads((composer.CAT/"templates/examples/standard-ship-plan.json").read_text())
        plan.pop("componentGeometry", None)
        plan["placements"] = [{"id":"kind:hangar","region":"shipDiagram",
                               "launchRate":3,"referenceLaunchRate":1}]
        sheet = composer.compose(plan)
        self.assertTrue(composer.validate_template_sheet(ET.fromstring(ET.tostring(sheet)))["valid"])
        mount = next(n for n in sheet.iter() if n.get("data-hangar-rates"))
        self.assertEqual(json.loads(mount.get("data-hangar-rates")), [3,1])
