import importlib.util
from pathlib import Path
import unittest

SCRIPT=Path(__file__).resolve().parents[2]/"scripts/scs-catalogue/clean-historical-presentations.py"
spec=importlib.util.spec_from_file_location("historical",SCRIPT)
historical=importlib.util.module_from_spec(spec)
spec.loader.exec_module(historical)

class HistoricalPresentationTests(unittest.TestCase):
    def test_printed_labels_preserve_conflicts(self):
        svg=b'<svg xmlns="http://www.w3.org/2000/svg"><text>Turn Cost: N/A</text><text>Turn Delay: <tspan>N/A</tspan></text><text>Turn Cost: 1 x Speed</text></svg>'
        self.assertEqual(historical.printed_labels(svg),
                         {"turnCost":["1 x Speed","N/A"],"turnDelay":["N/A"]})

    def test_rejects_unsafe_source_xml(self):
        with self.assertRaises(ValueError):
            historical.printed_labels(b'<!DOCTYPE svg><svg/>')

    def test_rejects_external_viewer_content(self):
        svg=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><image href="https://example.org/image"/></svg>'
        with self.assertRaises(ValueError):
            historical.validate_viewer(svg,"fixture")

if __name__=="__main__":
    unittest.main()
