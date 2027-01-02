"""Checks for the Stage 10.3G positioned SVG. Requires lxml."""
import hashlib
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from lxml import etree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs/historical-scs/constellation/confederation-master-stage10-3g-layout.svg"
OUTPUT = ROOT / "docs/historical-scs/constellation/confederation-master-stage10-3g-positioned.svg"
SCRIPT = ROOT / "scripts/scs-vectors/position-confederation-stage10g.py"

class PositionTests(unittest.TestCase):
    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "positioned.svg"
            subprocess.run([sys.executable, str(SCRIPT), str(SOURCE), str(dest)], check=True)
            self.assertEqual(dest.read_bytes(), OUTPUT.read_bytes())

    def test_preserve_artwork_and_cells(self):
        before, after = ET.parse(str(SOURCE)), ET.parse(str(OUTPUT))
        ns = {"s": "http://www.w3.org/2000/svg"}
        self.assertEqual(before.xpath("//s:path/@d", namespaces=ns),
                         after.xpath("//s:path/@d", namespaces=ns))
        for attr in ["data-source-cell", "data-arc-start", "data-arc-end",
                     "data-armour-rating", "data-scs-vector"]:
            self.assertEqual(before.xpath("//@" + attr), after.xpath("//@" + attr))
        command = after.xpath('//*[@data-source-cell and @data-scs-vector="command" and @fill="#ffffff"]')
        self.assertEqual({e.get("data-source-cell") for e in command},
                         {"command:1", "command:2", "command:3", "command:4"})

    def test_positioned_mounts_and_outlines(self):
        root = ET.parse(str(OUTPUT))
        mounts = set(root.xpath('//*[@data-stage10g-positioned]/@data-stage10g-positioned'))
        self.assertEqual(len(mounts), 24)
        outlines = set(root.xpath('//*[@data-stage10g-outline]/@data-stage10g-outline'))
        self.assertEqual(outlines, {"command", "sensor", "tractor", "engine", "reactor", "hangar"})

if __name__ == "__main__":
    unittest.main()
