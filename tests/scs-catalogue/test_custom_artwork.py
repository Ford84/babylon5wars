import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer", ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

class CustomArtworkTests(unittest.TestCase):
    def test_hybrid_and_numbered_icons(self):
        key=C.component_key_module()
        custom=key.custom_artwork()
        self.assertNotIn("weapon:federation-light-phaser-bank", custom["componentIcons"])
        self.assertNotIn("weapon:federation-medium-phaser-bank", custom["componentIcons"])
        for wid in ("weapon:confederation-mk-viii-interceptor","weapon:confederation-mk-xii-interceptor"):
            self.assertEqual(custom["sourceComponentIcons"][wid], "weapon:federation-light-phaser-bank")
        self.assertEqual(custom["componentIcons"]["weapon:confederation-mk-xviii-phaser"], "heavy-phaser-xviii")
        for icon in custom["icons"].values():
            key.custom_icon(icon)
        entry=C.catalogue()["custom-hybrid-em-gravitic-shield"]
        svg=C.fragment(entry)
        cells=[n for n in svg.iter() if n.get("data-damage-box-id")]
        self.assertEqual(len(cells),12)
        plan=json.loads((C.CAT/"templates/examples/standard-ship-plan.json").read_text())
        plan.pop("componentGeometry",None)
        plan["placements"]=[{"id":entry["id"],"region":"shipDiagram"},
                            {"id":"weapon:federation-light-phaser-bank","region":"shipDiagram"}]
        result=C.compose(plan)
        self.assertTrue(C.validate_template_sheet(ET.fromstring(ET.tostring(result)))["valid"])
        self.assertTrue(any(n.get("data-key-icon")==entry["id"] for n in result.iter()))
        with self.assertRaisesRegex(ValueError,"reconstructed damage grid"):
            C.component_library().shared.export("weapon:confederation-mk-xviii-phaser")
