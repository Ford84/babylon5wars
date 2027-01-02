import importlib.util
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("release",ROOT/"scripts/scs-catalogue/release-sheets.py")
release=importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


class ReleaseTests(unittest.TestCase):
    def test_transform_preserves_order(self):
        self.assertEqual(release.transformed([[2,4,6,8]],{"scale":.5,"translate":[10,20]}),
                         [[11,22,13,24]])

    def test_any_missing_cell_or_display_note_blocks_release(self):
        evidence={"source":{"cells":2,"poor":0},"migrated":{"cells":2,"poor":0}}
        self.assertTrue(release.eligible("ship",evidence,{"displayNotes":[]}))
        self.assertFalse(release.eligible("ship-draft",evidence,{"displayNotes":[]}))
        self.assertFalse(release.eligible("ship",evidence,{"displayNotes":["Missing chart"]}))
        evidence["migrated"]["poor"]=1
        self.assertFalse(release.eligible("ship",evidence,{"displayNotes":[]}))
        evidence["migrated"]={"cells":1,"poor":0}
        self.assertFalse(release.eligible("ship",evidence,{"displayNotes":[]}))

    def test_release_coverage_and_pinned_evidence(self):
        _,report=release.inputs()
        audit=release.read(release.AUDIT)
        registry=release.read(release.REGISTRY)["sheets"]
        self.assertEqual(set(audit["sheets"]),{i for i,r in report.items() if not r["displayNotes"]})
        expected={i for i,e in audit["sheets"].items() if release.eligible(i,e,report[i])}
        self.assertEqual(set(registry),expected)
        for ident,entry in registry.items():
            self.assertEqual(entry["svgSha256"],report[ident]["svgSha256"])
            asset=ROOT/"public"/entry["sheet"].lstrip("/")
            self.assertEqual(release.bulk.sha(asset.read_bytes()),entry["svgSha256"])


if __name__=="__main__":
    unittest.main()
