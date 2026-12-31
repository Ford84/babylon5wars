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
            self.assertEqual(e["status"],"generated-from-record")
            self.assertEqual(hashlib.sha256((cat.CAT/e["file"]).read_bytes()).hexdigest(),e["sha256"])
            with self.assertRaisesRegex(ValueError,"Generated weapon cards"):
                cat.fragment(e)
        self.assertEqual(index["unmatched"],[])

    def test_source_selections_can_be_inserted(self):
        for key in ["card-raider-battlewagon-v3-2e-sf-live-1",
                    "card-narn-tarza-live-shared-1",
                    "component-centauri-primus-v3-2e-sf-sensors",
                    "shared-card-flak-cannon"]:
            e=cat.catalogue()[key]
            root=cat.compose({"placements":[{"id":key,"x":5,"y":5}]})
            self.assertEqual(root.find(cat.S+"g").get("data-catalogue-id"),key)
            ids=[n.get("id") for n in root.iter() if n.get("id")]
            self.assertEqual(len(ids),len(set(ids)))
        with self.assertRaisesRegex(ValueError,"Generated weapon cards"):
            cat.compose({"placements":[{"id":"weapon-record-mass-driver","x":5,"y":5}]})
        with self.assertRaises(ValueError):
            cat.fragment(cat.catalogue()["card-narn-tarza-live-shared-1"],{"x":"y"})

    def test_arc_catalogue_and_previews(self):
        data=json.loads((cat.CAT/"arc-catalogue.json").read_text())
        arcs=data["entries"]
        self.assertEqual(len(arcs),len({e["id"] for e in arcs}))
        self.assertEqual(len(arcs),73)
        for span in (60,90,120,150,180,240):
            self.assertEqual({e["start"] for e in arcs if e["coverageDegrees"]==span},set(range(0,360,30)))
        for e in arcs:
            self.assertEqual(e["coverageDegrees"],(e["end"]-e["start"])%360 or 360)
            self.assertEqual(data["sources"][e["source"]],cat.source_index()["sources"][e["source"]])
            self.assertEqual(set(e["elements"]),set(e["sectorElements"]+e["gridElements"]))
            source=cat.artwork_module().source_tree(e["source"],data["sources"][e["source"]])
            nodes={n.get("id"):n for n in source.iter() if n.get("id")}
            self.assertEqual(len(set(e["gridElements"])),7,e["id"])
            self.assertTrue(all(nodes[k].get("stroke") and nodes[k].get("fill")=="none"
                                for k in e["gridElements"]),e["id"])
            self.assertTrue(nodes[e["sectorElements"][0]].get("fill","").startswith("#"),e["id"])
            fragment=cat.fragment(e)
            self.assertEqual([n.get("data-arc-layer") for n in fragment],
                             ["sector","grid"],e["id"])
            preview=cat.parse_svg(cat.CAT/"arcs"/(e["id"]+".svg"))
            self.assertEqual([n.get("data-arc-layer") for n in preview],
                             ["sector","grid"],e["id"])
            self.assertEqual(list(map(float,preview.get("viewBox").split())),e["viewBox"])
            ids=[n.get("id") for n in preview.iter() if n.get("id")]
            self.assertEqual(len(ids),len(set(ids)),e["id"])
            root=cat.compose({"placements":[{"id":e["id"],"x":10,"y":10}]})
            self.assertEqual(root.find(cat.S+"g").get("data-catalogue-id"),e["id"])

    def test_arc_grids_are_identical_and_centred(self):
        data=json.loads((cat.CAT/"arc-catalogue.json").read_text())
        common=None
        for e in data["entries"]:
            self.assertEqual(e["viewBox"],[-10,-10,20,20])
            self.assertGreater(e["gridScale"],0)
            preview=cat.parse_svg(cat.CAT/"arcs"/(e["id"]+".svg"))
            grid=next(n for n in preview if n.get("data-arc-layer")=="grid")
            encoded=ET.tostring(grid)
            if common is None:common=encoded
            self.assertEqual(encoded,common,e["id"])

    def test_arc_metadata_follows_catalogue_and_svg_placement(self):
        entries=json.loads((cat.CAT/"arc-catalogue.json").read_text())["entries"]
        for entry in entries:
            arc=cat.arc_metadata(entry)
            self.assertEqual(arc["coverageDegrees"],entry["coverageDegrees"])
            self.assertFalse(arc["verified"])
        for key,end,coverage in (("arc-300-060",60,120),("arc-000-000",360,360)):
            entry=cat.catalogue()[key]
            root=cat.compose({"placements":[{"id":key,"x":10,"y":10}]})
            group=root.find(cat.S+"g")
            self.assertEqual(group.get("data-arc-end"),str(end))
            self.assertEqual(group.get("data-arc-coverage-degrees"),str(coverage))
            self.assertEqual(group.get("data-arc-bearing-reference"),"bow-clockwise")
            self.assertEqual(group.get("data-arc-verified"),"false")
        with self.assertRaises(ValueError):
            cat.arc_metadata({"kind":"weapon-arc","start":300,"end":60,"coverageDegrees":90})
        with self.assertRaises(ValueError):
            cat.arc_metadata({"kind":"ship-component"})

    def test_arc_lookup_and_rotated_grid(self):
        import subprocess
        cli=ROOT/"scripts/scs-catalogue/compose.py"
        result=json.loads(subprocess.check_output([sys.executable,str(cli),"arc","300","60"]))
        self.assertEqual(result["arc"],{"start":300,"end":60,"coverageDegrees":120,"verified":False})
        full=json.loads(subprocess.check_output([sys.executable,str(cli),"arc","0","360"]))
        self.assertEqual(full["arc"]["coverageDegrees"],360)
        e=cat.catalogue()["arc-030-120"]
        root=cat.fragment(e)
        self.assertTrue(any(n.get("transform","").startswith("rotate(") for n in root.iter()))
        with self.assertRaises(ValueError):
            cat.compose({"placements":[{"id":e["id"],"x":10,"y":10},{"id":e["id"],"x":11,"y":10}]})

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

