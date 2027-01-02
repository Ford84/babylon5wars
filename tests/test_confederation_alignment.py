"""Check the Stage 10.3G alignment pass and preserved sheet data."""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from lxml import etree as ET

ROOT = Path(__file__).resolve().parents[1]
SHEETS = ROOT / "docs/historical-scs/constellation"
SOURCE = SHEETS / "confederation-master-stage10-3g-presentation.svg"
OUTPUT = SHEETS / "confederation-master-stage10-3g-aligned.svg"
SCRIPT = ROOT / "scripts/scs-vectors/align-confederation-stage10g.py"


class AlignmentTests(unittest.TestCase):
    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = Path(tmp) / "aligned.svg"
            subprocess.run([sys.executable, str(SCRIPT), str(SOURCE), str(result)], check=True)
            self.assertEqual(result.read_bytes(), OUTPUT.read_bytes())

    def test_preserve_geometry_and_ratings(self):
        before, after = ET.parse(str(SOURCE)), ET.parse(str(OUTPUT))
        self.assertEqual(before.xpath('//*[local-name()="path"]/@d'),
                         after.xpath('//*[local-name()="path"]/@d'))
        for attr in ["data-source-cell", "data-arc-start", "data-arc-end",
                     "data-arc-degrees", "data-armour-rating"]:
            self.assertEqual(before.xpath("//@" + attr), after.xpath("//@" + attr))
        self.assertEqual(after.xpath('//*[@data-sheet-title]/@data-sheet-title'),
                         ["Confederation Constellation"])

    def test_twin_prongs_and_labels(self):
        root = ET.parse(str(OUTPUT))
        names = [f"interceptor_{i}" for i in range(10)] + [f"heavy_interceptor_{i}" for i in range(4)]
        for name in names:
            groups = root.xpath('//*[@data-stage10g-positioned=$n]', n=name)
            self.assertTrue(groups, name)
            self.assertTrue(all(g.get("data-stage10g-prongs") == "forward" for g in groups))
            art = root.xpath('//*[@data-interceptor-artwork=$n]', n=name)
            self.assertTrue(art, name)
            self.assertTrue(all(e.get("transform", "").startswith("rotate(180 ") for e in art))
        self.assertEqual(set(root.xpath('//*[@data-stage10g-system-label]/@data-stage10g-system-label')),
                         {"sensor", "engine", "shield-generator", "hangar", "thruster.1", "thruster.3"}
                         | {f"deflector.{i}" for i in range(1, 5)})
        self.assertEqual(len(root.xpath('//*[@data-stage10f-armour]')), 39)


if __name__ == "__main__":
    unittest.main()
