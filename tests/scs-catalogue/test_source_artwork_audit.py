import gzip
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "source_audit", ROOT / "scripts/scs-catalogue/audit-source-artwork.py")
audit_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit_module)


class SourceAuditTests(unittest.TestCase):
    def fixture(self, root, elements):
        cat = root / "assets/scs-catalogue"
        cat.mkdir(parents=True)
        source = root / "public/images/test.svg"
        source.parent.mkdir(parents=True)
        data = b'<svg xmlns="http://www.w3.org/2000/svg"><path id="p"/><g><rect/></g></svg>'
        source.write_bytes(data)
        index = {
            "sources": {"public/images/test.svg": hashlib.sha256(data).hexdigest()},
            "entries": [{"id": "component-test", "kind": "ship-component",
                         "systemKind": "sensor", "status": "needs-outline-review",
                         "source": "public/images/test.svg", "elements": elements}],
        }
        with gzip.open(cat / "source-index.json.gz", "wt") as f:
            json.dump(index, f)
        for name, value in (("catalogue.json", {"entries": []}),
                            ("record-cards.json", []),
                            ("legend-icons.json", {"icons": {}})):
            (cat / name).write_text(json.dumps(value))
        return source

    def test_scanner_ids_and_review_queue(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root, ["p", "scscan0", "scscan1"])
            report = audit_module.audit(root, verify_sources=True)
            self.assertEqual(report["issues"], [])
            self.assertEqual(report["summary"]["sourceFilesChecked"], 1)
            self.assertEqual(report["reviewQueue"]["needs-outline-review"], ["component-test"])

    def test_missing_reference_and_changed_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = self.fixture(root, ["missing"])
            source.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
            report = audit_module.audit(root, verify_sources=True)
            self.assertEqual({p["issue"] for p in report["issues"]},
                             {"source-hash-mismatch", "missing-svg-elements"})


if __name__ == "__main__":
    unittest.main()
