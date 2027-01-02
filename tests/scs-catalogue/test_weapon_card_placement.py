import json
import pathlib
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from unittest.mock import patch

ROOT=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"scripts/scs-catalogue"))
import compose as cat

PULSE="component-death-four-horsemen-draft-w-02"
PULSE_2="component-death-four-horsemen-draft-w-03"
LASER="component-civilian-freedom-station-2258-w-01"

class WeaponCardPlacementTests(unittest.TestCase):
    def setUp(self):
        self.fragment=patch.object(cat,"fragment",side_effect=lambda *a,**k:ET.Element(cat.S+"svg"))
        self.fragment.start()
        self.addCleanup(self.fragment.stop)

    def test_components_attach_records_and_stack_unique_cards(self):
        root=cat.compose({"placements":[{"id":PULSE,"x":10,"y":10},
            {"id":PULSE_2,"x":80,"y":10},{"id":LASER,"x":150,"y":10}]})
        groups=list(root)
        components=[g for g in groups if g.get("data-catalogue-kind")=="ship-component"]
        cards=[g for g in groups if g.get("data-catalogue-kind")=="weapon-card"]
        self.assertEqual(len(components),3)
        self.assertEqual([g.get("data-weapon-id") for g in cards],
                         ["medium-pulse-cannon","medium-laser-cannon"])
        for g in components:
            record=json.loads(g.get("data-weapon-record"))
            self.assertEqual(record["id"],g.get("data-weapon-id"))
            self.assertEqual(cat.catalogue()[g.get("data-weapon-card-id")]["weaponId"],record["id"])
        boxes=[list(map(float,g.get("data-catalogue-box").split())) for g in cards]
        self.assertEqual(boxes[0][:2],[505.5,76.8])
        first=cat.card_frame("shared-card-medium-pulse-cannon")
        second=cat.card_frame("shared-card-medium-laser-cannon")
        self.assertAlmostEqual(boxes[0][1]+first["bottom"],boxes[1][1]+second["top"],places=5)
        self.assertAlmostEqual(first["stroke"],second["stroke"])


    def test_existing_and_explicit_cards_are_not_duplicated(self):
        with tempfile.TemporaryDirectory() as d:
            base=pathlib.Path(d)/"base.svg"
            base.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792">'
                '<g data-catalogue-kind="weapon-card" data-weapon-id="medium-pulse-cannon" '
                'data-catalogue-id="shared-card-medium-pulse-cannon" '
                'data-catalogue-box="505.5 76.8 90.44 73.04"/></svg>')
            root=cat.compose({"placements":[{"id":PULSE,"x":10,"y":10},
                {"id":LASER,"x":80,"y":10}]},base)
            cards=[g for g in root if g.get("data-catalogue-kind")=="weapon-card"]
            self.assertEqual([g.get("data-weapon-id") for g in cards],
                             ["medium-pulse-cannon","medium-laser-cannon"])
            first=cat.card_frame("shared-card-medium-pulse-cannon")
            second=cat.card_frame("shared-card-medium-laser-cannon")
            self.assertAlmostEqual(float(cards[1].get("data-catalogue-box").split()[1])+second["top"],
                                   76.8+first["bottom"],places=5)
        root=cat.compose({"placements":[{"id":PULSE,"x":10,"y":10},
            {"id":"medium-pulse-cannon","x":505.5,"y":76.8}]})
        self.assertEqual(sum(g.get("data-catalogue-kind")=="weapon-card" for g in root),1)
        self.assertEqual(root[0].get("data-weapon-card-id"),"shared-card-medium-pulse-cannon")

    def test_explicit_card_is_the_reference_for_all_mounts(self):
        with self.assertRaisesRegex(ValueError,"reviewed original"):
            cat.compose({"placements":[{"id":PULSE,"x":10,"y":10},
                {"id":"weapon-record-medium-pulse-cannon","x":505.5,"y":76.8}]})
        card="shared-card-medium-pulse-cannon"
        root=cat.compose({"placements":[{"id":PULSE,"x":10,"y":10},
            {"id":PULSE_2,"x":80,"y":10},{"id":card,"x":505.5,"y":76.8}]})
        mounts=[g for g in root if g.get("data-catalogue-kind")=="ship-component"]
        self.assertEqual([g.get("data-weapon-card-id") for g in mounts],[card,card])
        self.assertEqual(sum(g.get("data-catalogue-kind")=="weapon-card" for g in root),1)

    def test_frame_detection_and_only_shared_edges_overlap(self):
        frames=cat.card_frames_module()
        svg=ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(2 3) scale(1 2)">'
            '<path d="M1 1 H89 V30 H1 Z" fill="none" stroke="black" stroke-width=".75"/></g></svg>')
        frame=frames.find_frame(svg,[0,0,91,65])
        self.assertAlmostEqual(frame["top"],5)
        self.assertAlmostEqual(frame["bottom"],63)
        self.assertAlmostEqual(frame["stroke"],1.5)
        a=(0,0,91,65);b=(0,58,91,65)
        self.assertTrue(cat.shared_card_border(a,frame,b,frame))
        self.assertFalse(cat.shared_card_border(a,frame,(0,55,91,65),frame))
        self.assertIsNone(frames.find_frame(ET.Element(cat.S+"svg"),[0,0,91,65]))

    def test_standard_sheet_shared_edges_roundtrip(self):
        self.fragment.stop()
        plan=json.loads((cat.CAT/"templates/examples/standard-ship-plan.json").read_text())
        plan["placements"]=[{"id":PULSE,"region":"shipDiagram"},{"id":LASER,"region":"shipDiagram"}]
        root=cat.compose(plan)
        self.assertTrue(cat.validate_template_sheet(root)["valid"])
        cards=[g for g in root if g.get("data-catalogue-kind")=="weapon-card"]
        self.assertEqual(len(cards),2)
        boxes=[list(map(float,g.get("data-catalogue-box").split())) for g in cards]
        frames=[cat.card_frame(g.get("data-catalogue-id")) for g in cards]
        self.assertLess(boxes[1][1],boxes[0][1]+boxes[0][3])
        self.assertAlmostEqual(boxes[0][1]+frames[0]["bottom"],
                               boxes[1][1]+frames[1]["top"],places=5)

    def test_custom_area_and_overflow(self):
        area={"x":400,"y":100,"width":91,"height":140,"gap":3}
        root=cat.compose({"weaponCardArea":area,"placements":[
            {"id":PULSE,"x":10,"y":10},{"id":LASER,"x":80,"y":10}]})
        cards=[g for g in root if g.get("data-catalogue-kind")=="weapon-card"]
        self.assertEqual(float(cards[0].get("data-catalogue-box").split()[0]),400)
        area["height"]=60
        with self.assertRaisesRegex(ValueError,"No room"):
            cat.compose({"weaponCardArea":area,"placements":[
                {"id":PULSE,"x":10,"y":10},{"id":LASER,"x":80,"y":10}]})

    def test_registered_weapons_require_original_icon_bearing_cards(self):
        entries=cat.catalogue()
        weapons={e["weaponId"]:e for e in entries.values()
                 if e.get("kind")=="ship-component" and e.get("systemKind")=="weapon" and e.get("weaponId")}
        blocked={"confederation-mk-viii-interceptor","confederation-mk-xii-interceptor",
                 "confederation-mk-xviii-phaser","confederation-photon-torpedo"}
        self.assertEqual(len(weapons),82)
        self.assertTrue(blocked<=weapons.keys())
        for wid,e in weapons.items():
            attachment=cat.weapon_attachment(e,entries)
            self.assertEqual(attachment["weaponCardId"],"shared-card-"+wid)
            self.assertEqual(attachment["weaponCardMatchBasis"],
                             "user-approved-custom" if wid in blocked else "reviewed-source")
            self.assertEqual(attachment["weaponRecord"]["id"],wid)
            self.assertEqual(entries[attachment["weaponCardId"]]["weaponId"],wid)
        self.assertIn("federation-photon-torpedo",weapons)

    def test_unlinked_weapon_fails_instead_of_guessing(self):
        with self.assertRaisesRegex(ValueError,"No mechanical"):
            cat.weapon_card_for({"id":"unknown","weaponId":"missing"},cat.catalogue())

if __name__=="__main__":
    unittest.main()
