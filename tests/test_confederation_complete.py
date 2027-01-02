"""Verify the complete Stage 10.3G visual sheet against the approved specification."""
from collections import Counter
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from lxml import etree as ET

ROOT=Path(__file__).resolve().parents[1]
SHEETS=ROOT/"docs/historical-scs/constellation"
SOURCE=SHEETS/"confederation-master-stage10-3g-aligned.svg"
OUTPUT=SHEETS/"confederation-master-stage10-3g-complete.svg"
SPEC=SHEETS/"confederation-variant-spec.json"
SCRIPT=ROOT/"scripts/scs-vectors/complete-confederation-stage10g.py"

class CompleteSheetTests(unittest.TestCase):
    def test_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            result=Path(tmp)/"complete.svg"
            subprocess.run([sys.executable,str(SCRIPT),str(SOURCE),str(SPEC),str(result)],check=True)
            self.assertEqual(result.read_bytes(),OUTPUT.read_bytes())

    def test_every_approved_cell_is_present_once(self):
        root=ET.parse(str(OUTPUT))
        systems=json.loads(SPEC.read_text())["systems"]
        ids=root.xpath("//@data-variant-cell")
        self.assertEqual(len(ids),725)
        self.assertEqual(len(ids),len(set(ids)))
        self.assertEqual(set(ids),{f"{s}:{i}" for s,(n,_) in systems.items() for i in range(1,n+1)})
        counts=Counter(i.rsplit(":",1)[0] for i in ids)
        self.assertEqual(counts,{s:v[0] for s,v in systems.items()})
        for cell in root.xpath('//*[@data-variant-cell]'):
            self.assertFalse(any(a.get("display")=="none" for a in [cell,*cell.iterancestors()]))

    def test_separate_shields_and_jump_engine(self):
        root=ET.parse(str(OUTPUT))
        groups=root.xpath('//*[@data-variant-system]')
        self.assertEqual({g.get("data-variant-system") for g in groups},
                         {f"{t}_{i}" for t in ("regen","hybrid") for i in range(4)}|{"jump_aft_centre"})
        self.assertEqual(root.xpath('//*[@data-shield-face]/@data-shield-capacity'),["36"]*4)
        self.assertEqual(root.xpath('//*[@data-sheet-title]/@data-sheet-title'),["Confederation Constellation"])
        self.assertEqual(root.getroot().get("viewBox"),"0 0 612 792")

if __name__=="__main__":
    unittest.main()
