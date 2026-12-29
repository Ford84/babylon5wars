import hashlib
import importlib.util
import json
import pathlib
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT / "scripts/scs-catalogue"))
import compose as cat

class CatalogueTests(unittest.TestCase):
    def test_sources_and_fragments(self):
        entries={e["id"]:e for e in json.loads((cat.CAT/"catalogue.json").read_text())["entries"]}
        self.assertEqual(sum(e["kind"]=="weapon-card" for e in entries.values()),8)
        self.assertGreaterEqual(sum(e["kind"]=="ship-component" for e in entries.values()),18)
        for e in entries.values():
            self.assertEqual(hashlib.sha256((ROOT/e["source"]).read_bytes()).hexdigest(),e["sourceSha256"])
            root=cat.fragment(e)
            self.assertEqual(len(list(map(float,root.get("viewBox").split()))),4)
            ids=[n.get("id") for n in root.iter() if n.get("id")]
            self.assertEqual(len(ids),len(set(ids)),e["id"])
            self.assertTrue(list(root.iter(cat.S+"path")) or list(root.iter(cat.S+"rect")),e["id"])
            self.assertFalse(any(n.tag==cat.S+"script" for n in root.iter()))
            cat.place(ET.Element(cat.S+"svg"),e,{"x":0,"y":0},0,set())


    def test_expanded_inventory(self):
        index=cat.source_index()
        summary=json.loads((cat.CAT/"index-summary.json").read_text())
        self.assertEqual(len(index["sources"]),summary["liveSheets"])
        self.assertEqual(sum(e["kind"]=="weapon-card" for e in index["entries"]),summary["weaponCardSelections"])
        self.assertEqual(sum(e["kind"]=="ship-component" for e in index["entries"]),summary["componentSelections"])
        records=json.loads((cat.CAT/"weapon-records.json").read_text())
        cards=json.loads((cat.CAT/"record-cards.json").read_text())
        self.assertEqual(set(records),{e["weaponId"] for e in cards})
        for e in cards:
            cat.fragment(e)
        self.assertEqual(index["unmatched"],[])

    def test_source_selections_can_be_inserted(self):
        for key in ["card-raider-battlewagon-v3-2e-sf-live-1",
                    "card-narn-tarza-live-shared-1",
                    "component-centauri-primus-v3-2e-sf-sensors",
                    "weapon-record-mass-driver"]:
            e=cat.catalogue()[key]
            root=cat.compose({"placements":[{"id":key,"x":5,"y":5}]})
            self.assertEqual(root.find(cat.S+"g").get("data-catalogue-id"),key)
            ids=[n.get("id") for n in root.iter() if n.get("id")]
            self.assertEqual(len(ids),len(set(ids)))
        with self.assertRaises(ValueError):
            cat.fragment(cat.catalogue()["card-narn-tarza-live-shared-1"],{"x":"y"})

    def test_repeated_components_have_unique_ids(self):
        root=cat.compose({"placements":[
            {"id":"sensors","x":10,"y":10},
            {"id":"sensors","x":100,"y":10}]})
        ids=[n.get("id") for n in root.iter() if n.get("id")]
        self.assertEqual(len(ids),len(set(ids)))
        self.assertEqual(len(root.findall(cat.S+"g")),2)

    def test_reject_bad_placements(self):
        for plan in [
            {"placements":[{"id":"missing","x":0,"y":0}]},
            {"placements":[{"id":"sensors","x":-1,"y":0}]},
            {"placements":[{"id":"sensors","x":610,"y":0}]},
            {"placements":[{"id":"sensors","x":float("nan"),"y":0}]},
            {"placements":[{"id":"sensors","x":0,"y":0},{"id":"sensors","x":1,"y":1}]},
            {"occupied":[[0,0,100,100]],"placements":[{"id":"sensors","x":1,"y":1}]}
        ]:
            with self.assertRaises(ValueError):
                cat.compose(plan)

    def test_unknown_fields_and_no_overwrite(self):
        with self.assertRaises(ValueError):
            cat.fragment(cat.catalogue()["sensors"],{"missing":"x"})
        with tempfile.TemporaryDirectory() as d:
            output=pathlib.Path(d)/"draft.svg"
            cat.write_new(output,cat.compose({}))
            with self.assertRaises(FileExistsError):
                cat.write_new(output,cat.compose({}))

    @unittest.skipUnless(importlib.util.find_spec("fontTools"),"FontTools required for text editing")
    def test_text_edit_keeps_source_geometry(self):
        e=cat.catalogue()["medium-laser-cannon"]
        key=next(k for k,v in e["fields"].items() if v=="Class: Laser")
        root=cat.fragment(e,{key:"Class: Ion"})
        field=next(n for n in root.iter(cat.S+"text") if n.get("data-field")==key)
        self.assertEqual("".join(field.itertext()),"Class: Ion")
        with self.assertRaises(ValueError):
            cat.fragment(e,{key:"Class: Laser Cannon"})

if __name__=="__main__":
    unittest.main()
