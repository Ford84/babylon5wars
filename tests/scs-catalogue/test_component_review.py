import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("review_components", ROOT / "scripts/scs-catalogue/review-components.py")
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)


class ReviewTests(unittest.TestCase):
    def test_vector_gate_rejects_raster_and_external_references(self):
        for contents in ('<image href="data:image/png;base64,AAAA"/>',
                         '<use href="https://example.com/a.svg#x"/>',
                         '<foreignObject/>'):
            svg = ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg">' + contents + '</svg>')
            with self.assertRaises(R.library.VectorRequired):
                R.library.require_vectors(svg)

    def test_review_requires_current_preview_and_saves_vector_approval(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cat = root / "assets/scs-catalogue"
            cat.mkdir(parents=True)
            src = root / "public/images/test.svg"
            src.parent.mkdir(parents=True)
            data = b'<svg xmlns="http://www.w3.org/2000/svg"><path id="p" d="M0 0L5 5"/></svg>'
            src.write_bytes(data)
            index = {"sources": {"public/images/test.svg": hashlib.sha256(data).hexdigest()},
                     "entries": [{"id": "sensor", "kind": "ship-component", "systemKind": "sensor",
                                  "source": "public/images/test.svg", "elements": ["p"],
                                  "viewBox": [0, 0, 5, 5]}]}
            with gzip.open(cat / "source-index.json.gz", "wt") as f:
                json.dump(index, f)
            (cat / "catalogue.json").write_text('{"entries":[]}')
            reviews = cat / "component-artwork-reviews.json"
            reviews.write_text('{"version":1,"entries":{}}')
            original = R.library.ComponentLibrary
            with patch.object(R, "REVIEWS", reviews), patch.object(
                    R.library, "ComponentLibrary", side_effect=lambda: original(root)):
                changes = {"icon": {"elements": ["p"], "viewBox": [0, 0, 5, 5]}}
                preview = R.preview("sensor", changes)
                self.assertTrue(preview["component"] and preview["icon"])
                request = {"id": "sensor", "changes": changes, "status": "approved",
                           "note": "Compared both vectors", "revision": preview["revision"],
                           "fingerprint": preview["selection"]["selectionSha256"]}
                R.save(request)
                self.assertEqual(json.loads(reviews.read_text())["entries"]["sensor"]["status"], "approved")
                with self.assertRaisesRegex(ValueError, "changed"):
                    R.save(request)


if __name__ == "__main__":
    unittest.main()
