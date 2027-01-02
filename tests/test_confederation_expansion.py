"""Verify the Stage 10.3G component expansion and unchanged cell identities."""
import tempfile
import unittest
import re
from pathlib import Path
from lxml import etree as ET

BASE = Path("docs/historical-scs/constellation")
SOURCE = BASE / "confederation-master-stage10-3g-complete.svg"
EXPANDED = BASE / "confederation-master-stage10-3g-expanded.svg"

def cells(root):
    nodes = root.xpath('//*[@data-variant-cell]')
    result = {n.get("data-variant-cell"): n for n in nodes}
    if len(result) != len(nodes):
        raise AssertionError("Duplicate cell IDs")
    return result

class ExpansionTest(unittest.TestCase):
    def test_cells_and_outline_markers(self):
        before, after = ET.parse(SOURCE), ET.parse(EXPANDED)
        a, b = cells(before), cells(after)
        self.assertEqual(len(b), 725)
        self.assertEqual(a.keys(), b.keys())
        for key in a:
            expected = a[key].get("d")
            if re.fullmatch(r"interceptor_[0-9]:3", key):
                expected = re.sub(r"([MH])([-\d.]+)",
                                  lambda m: m[1] + f"{float(m[2]) - 3.375:.4f}", expected)
            self.assertEqual(expected, b[key].get("d"))
            if key.startswith("warp_"):
                self.assertEqual(b[key].get("transform"),
                                 "translate(0 10) " + a[key].get("transform", ""))
            else:
                self.assertEqual(a[key].get("transform"), b[key].get("transform"))
        names = {e.get("data-stage10g-expanded")
                 for e in after.xpath('//*[@data-stage10g-expanded]')}
        self.assertEqual(names, {"sensor", "engine", "reactor", "hangar", "tractor",
                                 "shield-generator", *(f"warp-engine.{i}" for i in range(1, 5))})
        for i in range(1, 5):
            grid = after.xpath('//*[@data-scs-vector=$v and @data-layer="cells"]',
                               v=f"warp-engine.{i}")
            self.assertEqual(len(grid), 90)
            self.assertTrue(all(e.get("transform", "").startswith("translate(0 10)") for e in grid))

    def test_rebuild(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "expand", "scripts/scs-vectors/expand-confederation-stage10g.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "expanded.svg"
            module.run(SOURCE, output)
            self.assertEqual(output.read_bytes(), EXPANDED.read_bytes())

if __name__ == "__main__":
    unittest.main()
