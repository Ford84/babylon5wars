"""Verify Stage 10.3G facing, grid preservation and repeatable output."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from lxml import etree as ET

ROOT = Path(__file__).resolve().parents[1]
SHEETS = ROOT / "docs/historical-scs/constellation"
SOURCE = SHEETS / "confederation-master-stage10-3g-positioned.svg"
OUTPUT = SHEETS / "confederation-master-stage10-3g-facing.svg"
SCRIPT = ROOT / "scripts/scs-vectors/fit-confederation-stage10g.py"

class FacingTests(unittest.TestCase):
    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "facing.svg"
            subprocess.run([sys.executable, str(SCRIPT), str(SOURCE), str(dest)], check=True)
            self.assertEqual(dest.read_bytes(), OUTPUT.read_bytes())

    def test_preserve_paths_cells_and_arcs(self):
        before, after = ET.parse(str(SOURCE)), ET.parse(str(OUTPUT))
        ns = {"s": "http://www.w3.org/2000/svg"}
        self.assertEqual(before.xpath("//s:path/@d", namespaces=ns),
                         after.xpath("//s:path/@d", namespaces=ns))
        for key in ["data-source-cell", "data-arc-start", "data-arc-end",
                    "data-arc-degrees", "data-armour-rating"]:
            self.assertEqual(before.xpath("//@" + key), after.xpath("//@" + key))

    def test_headings(self):
        root = ET.parse(str(OUTPUT))
        expected = {"photon_forward": -90, "photon_aft": 90}
        expected.update({f"phaser_{i}": -90 if i < 4 else 90 for i in range(8)})
        expected.update({f"interceptor_{i}": -90 if i < 4 else 90 if i < 6 else 180 if i < 8 else 0
                         for i in range(10)})
        expected.update({f"heavy_interceptor_{i}": 180 if i in (0, 2) else 0 for i in range(4)})
        for name, heading in expected.items():
            groups = root.xpath('//*[@data-stage10g-positioned=$v]', v=name)
            self.assertTrue(groups, name)
            self.assertTrue(all(g.get("data-stage10g-heading") == str(heading) for g in groups), name)

    def test_fitted_outlines(self):
        root = ET.parse(str(OUTPUT))
        names = set(root.xpath('//*[@data-stage10g-fit]/@data-stage10g-fit'))
        self.assertEqual(names, {"shield-generator", "thruster.1", "thruster.3"}
                         | {f"deflector.{i}" for i in range(1, 5)}
                         | {f"warp-engine.{i}" for i in range(1, 5)})

if __name__ == "__main__":
    unittest.main()
