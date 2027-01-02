import importlib.util
import pathlib
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("scs_import", ROOT / "scripts/import-scs.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
NS = "{http://www.w3.org/2000/svg}"
FONTS = ROOT / "public/fonts"


class ScsImportFonts(unittest.TestCase):
    def test_positioned_and_aligned_text_uses_mapped_fonts(self):
        source = b"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792">
          <text id="section" font-family="Omni Black" font-size="10" transform="translate(2 3)">
            <tspan x="10 19" y="20">AF</tspan></text>
          <text id="name" font-family="Badloc ICG" font-size="32">
            <tspan x="30" y="40" textLength="25" lengthAdjust="spacingAndGlyphs">AB</tspan></text>
          <text id="rating" font-family="Engravers Gothic BT" font-size="8" x="50" y="60" text-anchor="middle">12</text>
        </svg>"""
        result, report = module.outline_positioned_text(source, FONTS)
        root = ET.fromstring(result)
        self.assertFalse(list(root.iter(NS + "text")))
        self.assertEqual(report["outlinedGlyphs"], 6)
        self.assertEqual(set(report["fontOutlines"]), {"Omni Black", "Badloc ICG", "Engravers Gothic BT"})
        section = next(e for e in root.iter() if e.get("id") == "section")
        self.assertEqual(section.get("transform"), "translate(2 3)")
        transforms = [e.get("transform") for e in section.iter(NS + "use")]
        self.assertTrue(transforms[0].startswith("translate(10.00000000 20.00000000)"))
        self.assertTrue(transforms[1].startswith("translate(19.00000000 20.00000000)"))

    def test_unknown_face_and_incomplete_positions_fail(self):
        for family, span in [("Unknown", '<tspan x="1" y="2">AB</tspan>'),
                             ("City", '<tspan x="1 2 3" y="2">AB</tspan>')]:
            source = ('<svg xmlns="http://www.w3.org/2000/svg"><text font-family="' +
                      family + '" font-size="10">' + span + '</text></svg>').encode()
            with self.assertRaises(ValueError):
                module.outline_positioned_text(source, FONTS)

    def test_existing_ids_are_not_overwritten(self):
        source = b'<svg xmlns="http://www.w3.org/2000/svg"><path id="scs-actual-glyph-0"/></svg>'
        with self.assertRaisesRegex(ValueError, "collision"):
            module.outline_positioned_text(source, FONTS)


if __name__ == "__main__":
    unittest.main()
