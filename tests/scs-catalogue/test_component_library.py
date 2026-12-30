import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "component_library", ROOT / "scripts/scs-catalogue/component-library.py")
library = importlib.util.module_from_spec(spec)
spec.loader.exec_module(library)


class ComponentLibraryTests(unittest.TestCase):
    def fixture(self, root):
        cat = root / "assets/scs-catalogue"
        cat.mkdir(parents=True)
        source = root / "public/images/source.svg"
        source.parent.mkdir(parents=True)
        data = (b'<svg xmlns="http://www.w3.org/2000/svg"><defs><g id="group">'
                b'<path id="shared" d="M0 0L5 5"/></g></defs>'
                b'<use id="use" href="#group"/></svg>')
        source.write_bytes(data)
        index = {"sources": {"public/images/source.svg": hashlib.sha256(data).hexdigest()},
                 "entries": [{"id": "component-test", "kind": "ship-component",
                              "systemKind": "sensor", "source": "public/images/source.svg",
                              "elements": ["shared", "use"], "viewBox": [0, 0, 10, 10],
                              "status": "outline-selection"}]}
        with gzip.open(cat / "source-index.json.gz", "wt") as f:
            json.dump(index, f)
        (cat / "catalogue.json").write_text('{"entries":[]}')
        (cat / "component-artwork-reviews.json").write_text('{"version":1,"entries":{}}')
        return cat

    def test_original_vectors_and_reference_collisions(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            lib = library.ComponentLibrary(root)
            with self.assertRaisesRegex(ValueError, "visual approval"):
                lib.export("component-test")
            svg = lib.export("component-test", draft=True)
            ids = [n.get("id") for n in svg.iter() if n.get("id")]
            self.assertEqual(len(ids), len(set(ids)))
            self.assertTrue(any(n.get("d") == "M0 0L5 5" for n in svg.iter()))
            self.assertTrue(any(n.get("href") == "#group" for n in svg.iter()))
            with self.assertRaisesRegex(ValueError, "icon selection"):
                lib.export("component-test", draft=True, part="icon")
            self.assertEqual(lib.audit(extract=True)["failures"], [])

    def test_approval_binds_component_and_icon(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cat = self.fixture(root)
            path = cat / "component-artwork-reviews.json"
            review = {"icon": {"elements": ["shared"], "viewBox": [0, 0, 5, 5]}}
            path.write_text(json.dumps({"version": 1, "entries": {"component-test": review}}))
            fingerprint = library.ComponentLibrary(root).selection("component-test")["selectionSha256"]
            review.update(status="approved", selectionSha256=fingerprint, note="Compared with source")
            path.write_text(json.dumps({"version": 1, "entries": {"component-test": review}}))
            lib = library.ComponentLibrary(root)
            self.assertEqual(lib.selection("component-test")["reviewStatus"], "approved")
            self.assertTrue(any(n.get("d") == "M0 0L5 5" for n in lib.export("component-test", part="icon").iter()))
            review["icon"]["viewBox"][2] = 4
            path.write_text(json.dumps({"version": 1, "entries": {"component-test": review}}))
            with self.assertRaisesRegex(ValueError, "fingerprint"):
                library.ComponentLibrary(root).selection("component-test")

    def test_changed_source_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            (root / "public/images/source.svg").write_text("<svg/>")
            lib = library.ComponentLibrary(root)
            with self.assertRaisesRegex(ValueError, "Source SVG changed"):
                lib.export("component-test", draft=True)


if __name__ == "__main__":
    unittest.main()
