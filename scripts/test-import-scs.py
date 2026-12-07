import importlib.util
import pathlib
import unittest
import xml.etree.ElementTree as ET
import fitz

spec = importlib.util.spec_from_file_location("import_scs", pathlib.Path(__file__).with_name("import-scs.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

def sheet(width=612, height=792, text=True):
    with fitz.open() as doc:
        page = doc.new_page(width=width, height=height)
        page.draw_rect(fitz.Rect(20, 20, 30, 30))
        if text:
            page.insert_text((40, 40), "SCS", fontname="helv")
        return doc.tobytes()

class ConversionTests(unittest.TestCase):
    def test_reproducible_with_explicit_font_review(self):
        pdf = sheet()
        mapping = {"Helvetica": "Arial"}
        first, report = module.convert_bytes(pdf, mapping)
        second, other = module.convert_bytes(pdf, mapping)
        self.assertEqual(first, second)
        self.assertEqual(report, other)
        self.assertEqual(report["svg_sha256"], module.sha256(first))
        self.assertEqual(report["source_sha256"], module.sha256(pdf))
        self.assertEqual(report["visual_acceptance"], "pending")
        root = ET.fromstring(first)
        self.assertEqual(root.get("viewBox"), "0 0 612 792")
        self.assertEqual(root.find(".//{http://www.w3.org/2000/svg}text").get("font-family"), "Arial")
        with fitz.open(stream=pdf, filetype="pdf") as doc:
            original = ET.fromstring(doc[0].get_svg_image(text_as_path=False))
        ns = "{http://www.w3.org/2000/svg}"
        self.assertEqual([e.attrib for e in original.iter(ns+"path")],
                         [e.attrib for e in root.iter(ns+"path")])
        self.assertEqual([e.attrib for e in original.iter(ns+"tspan")],
                         [e.attrib for e in root.iter(ns+"tspan")])

    def test_reviewed_font_alias_uses_target_city_weight(self):
        root = ET.fromstring(module.convert_bytes(sheet(), {"Helvetica": "City"})[0])
        element = root.find(".//{http://www.w3.org/2000/svg}text")
        self.assertEqual(element.get("font-family"), "City")
        self.assertEqual(element.get("font-weight"), "500")

    def test_reviewed_role_maps_exact_text_and_preserves_fail_closed(self):
        pdf = sheet()
        mapping = {"Helvetica": [{"text": "SCS", "face": "Badloc ICG", "role": "ship title"}]}
        data, report = module.convert_bytes(pdf, mapping)
        element = ET.fromstring(data).find(".//{http://www.w3.org/2000/svg}text")
        self.assertEqual(element.get("font-family"), "Badloc ICG")
        self.assertEqual(element.get("font-weight"), "400")
        self.assertEqual(report["reviewed_font_roles"][0]["role"], "ship title")
        mapping["Helvetica"][0]["text"] = "UNRELATED"
        with self.assertRaisesRegex(ValueError, "Unmapped fonts"):
            module.convert_bytes(pdf, mapping)

    def test_reviewed_role_rejects_uninstalled_face(self):
        with self.assertRaisesRegex(ValueError, "Invalid reviewed font role"):
            module.convert_bytes(sheet(), {"Helvetica": [{"text": "SCS", "face": "Uninstalled", "role": "title"}]})

    def test_pdf_tab_placeholders_keep_source_positions(self):
        ns = "{http://www.w3.org/2000/svg}"
        root = ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg"><text><tspan x="1 2 3 4 5 6 7" y="10">\ufffd1:\ufffdABC</tspan></text></svg>')
        span = root.find(".//" + ns + "tspan")
        positions = dict(span.attrib)
        module.normalize_pdf_placeholders(root)
        self.assertEqual(span.text, " 1: ABC")
        self.assertEqual(len(span.text), len(span.get("x").split()))
        self.assertEqual(span.attrib, positions)
        module.normalize_pdf_placeholders(root)
        self.assertEqual(span.text, " 1: ABC")

    def test_unknown_font_is_not_silently_substituted(self):
        with self.assertRaisesRegex(ValueError, "Unmapped fonts"):
            module.convert_bytes(sheet())

    def test_wrong_dimensions_rejected(self):
        with self.assertRaisesRegex(ValueError, "coordinates"):
            module.convert_bytes(sheet(600, 800), {"Helvetica": "Arial"})

    def test_no_editable_text_rejected(self):
        with self.assertRaisesRegex(ValueError, "No editable text"):
            module.convert_bytes(sheet(text=False))

if __name__ == "__main__":
    unittest.main()
