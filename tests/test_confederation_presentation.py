"""Check the Confederation title and the restored portrait."""
import base64
import hashlib
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from lxml import etree as ET

ROOT = Path(__file__).resolve().parents[1]
SHEETS = ROOT / "docs/historical-scs/constellation"
SOURCE = SHEETS / "confederation-master-stage10-3g-facing.svg"
OUTPUT = SHEETS / "confederation-master-stage10-3g-presentation.svg"
PORTRAIT = SHEETS / "assets/confederation-constellation-portrait.jpg"
SCRIPT = ROOT / "scripts/scs-vectors/set-confederation-presentation.py"

class PresentationTests(unittest.TestCase):
    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "sheet.svg"
            subprocess.run([sys.executable, str(SCRIPT), str(SOURCE), str(PORTRAIT), str(dest)], check=True)
            self.assertEqual(dest.read_bytes(), OUTPUT.read_bytes())

    def test_title_and_portrait(self):
        root = ET.parse(str(OUTPUT))
        titles = root.xpath('//*[@data-sheet-title="Confederation Constellation"]')
        self.assertEqual(len(titles), 1)
        letters = {0:"f",1:"e",2:"d",3:"r",4:"a",5:"t",6:"i",7:"o",8:"n",9:"c",10:"s",11:"l"}
        ids = [int(e.get("{http://www.w3.org/1999/xlink}href").split("-")[-1]) for e in titles[0]]
        self.assertEqual("".join(letters[i] for i in ids), "confederationconstellation")
        portrait = root.xpath('//*[@data-constellation-portrait="true"]')[0]
        data = portrait.get("{http://www.w3.org/1999/xlink}href").split(",", 1)[1]
        self.assertEqual(base64.b64decode(data), PORTRAIT.read_bytes())

    def test_damage_and_heading_preserved(self):
        before, after = ET.parse(str(SOURCE)), ET.parse(str(OUTPUT))
        for attr in ["data-source-cell", "data-stage10g-heading", "data-arc-start",
                     "data-arc-end", "data-armour-rating"]:
            self.assertEqual(before.xpath("//@"+attr), after.xpath("//@"+attr))

if __name__ == "__main__":
    unittest.main()
