"""Regression checks for reviewed shared artwork and the source-to-sheet links."""
import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)
PULSE = "weapon:medium-pulse-cannon"
FLAK = "weapon:flak-cannon"
BLOCKED = {"weapon:confederation-" + suffix for suffix in
           ("mk-viii-interceptor", "mk-xii-interceptor", "mk-xviii-phaser", "photon-torpedo")}


def plan(*ids):
    data = json.loads((C.CAT / "templates/examples/standard-ship-plan.json").read_text())
    data.pop("componentGeometry", None)
    data["placements"] = [{"id": key, "region": "shipDiagram"} for key in ids]
    return data


def make_sheet(data):
    root = ET.fromstring(ET.tostring(C.compose(data)))
    C.validate_template_sheet(root)
    return root


class SharedComponentTests(unittest.TestCase):
    def test_all_installations_keep_original_fields(self):
        shared = C.component_library().shared
        entries = C.catalogue()
        self.assertEqual(len(shared.links), 7564)
        for ident, original in C.component_library().entries.items():
            linked = dict(entries[ident])
            self.assertEqual(linked.pop("sharedComponentId"), shared.links[ident])
            self.assertEqual(linked, original)
        self.assertEqual(shared.links["interceptor-mount"], "weapon:confederation-mk-viii-interceptor")
        self.assertEqual(shared.links["regenerator"], "kind:regenerative-projector")
        self.assertEqual(shared.links["em-gravitic-shield"], "kind:shield")
        self.assertEqual(sum(v == "kind:em-shield" for v in shared.links.values()), 61)
        self.assertEqual(sum(v == FLAK for v in shared.links.values()), 4)

    def test_full_catalogue_round_trip(self):
        shared = C.component_library().shared
        self.assertEqual(len(shared.systems), 109)
        for key, item in shared.systems.items():
            with self.subTest(key=key):
                if key in BLOCKED or key == "kind:shield":
                    with self.assertRaisesRegex(ValueError, "reconstructed damage grid"):
                        C.compose(plan(key))
                    if key in BLOCKED:
                        shared.export(key, "card")
                        self.assertEqual(C.weapon_card_for({"id": key, "weaponId": key[7:]},
                                         C.catalogue())["matchBasis"], "user-approved-custom")
                    with self.assertRaisesRegex(ValueError, "reconstructed damage grid"):
                        shared.export(key)
                    shared.export(key, draft=True)
                    continue
                root = make_sheet(plan(key))
                ids = [n.get("id") for n in root.iter() if n.get("id")]
                self.assertEqual(len(ids), len(set(ids)))
                self.assertEqual([n.get("data-key-icon") for n in root.iter()
                                  if n.get("data-key-icon")], [key])
                groups = [n for n in root.iter() if n.get("data-shared-component-id")]
                self.assertEqual(len(groups), 2 if "card" in item else 1)
                for node in groups:
                    C.component_library().check_vectors(node)
                    self.assertEqual(node.get("data-shared-component-id"), key)
                    self.assertTrue(node.get("data-critical-table-id"))
                if "card" in item:
                    self.assertEqual(groups[0].get("data-weapon-card-id"), groups[1].get("data-catalogue-id"))
                    self.assertEqual(json.loads(groups[0].get("data-weapon-record")), C.weapon_records()[key[7:]])

    def test_source_evidence_and_rejected_installations(self):
        lib = C.component_library()
        shared = lib.shared
        self.assertEqual(shared.held, BLOCKED | {"kind:shield"})
        verified = [v["gridReview"] for k, v in shared.systems.items() if k not in shared.held]
        self.assertEqual(len(verified), 104)
        self.assertEqual(sum(v["cells"] for v in verified), 1043)
        self.assertEqual(sum(v["paths"] for v in verified), 2316)
        self.assertEqual(len({v["pdfSha256"] for v in verified}), 73)
        self.assertEqual(shared.systems["kind:structure"]["gridReview"]["cells"], 48)
        self.assertEqual(len(shared.rejected), 43)
        self.assertTrue({"warp-engine", "regenerator", "em-gravitic-shield", "interceptor-mount",
                         "component-centauri-primus-varla-prido-heavy-15"} <= shared.rejected)
        for ident in shared.rejected:
            with self.subTest(ident=ident):
                self.assertEqual(lib.selection(ident)["reviewStatus"], "rejected")
                with self.assertRaisesRegex(ValueError, "reconstructed damage grid"):
                    shared.export(ident)
                with self.assertRaisesRegex(ValueError, "reconstructed damage grid"):
                    C.compose(plan(ident))
        with self.assertRaisesRegex(ValueError, "visual approval"):
            lib.export("component-confederation-constellation-v1-2e-st-hybrid-0")

    def test_donor_changes_do_not_promote_the_custom_grids(self):
        shared = C.component_library().shared
        for key, old, new, donor in (("weapon:heavy-array", 8, 8, "darmoti"),
                                     ("kind:regenerative-projector", 7, 6, "federation-constellation"),
                                     ("kind:warp-engine", 45, 26, "federation-constellation")):
            record = shared.systems[key]
            self.assertEqual(record["rejectedGrid"]["cells"], old)
            self.assertEqual(record["gridReview"]["cells"], new)
            for part in ("component", "icon", "card") if "card" in record else ("component", "icon"):
                self.assertEqual(record[part]["source"], "public/images/" + donor + "-live.svg")
            shared.export(record["sourceComponentId"])
            self.assertFalse(any(n.get("data-damage-box-id") for n in shared.export(key).iter()))
        self.assertIn("scscan2110", {n.get("id") for n in shared.export("kind:warp-engine").iter()})

    def test_pulse_tips_original_grome_paths_and_duplicates(self):
        shared = C.component_library().shared
        pulse = shared.export(PULSE)
        self.assertTrue({"scscan"+str(i) for i in range(1618, 1624)} <= {n.get("id") for n in pulse.iter()})
        data = plan(FLAK, FLAK)
        for number, item in enumerate(data["placements"], 1):
            item["mount"] = {"arcId": "arc-300-060", "number": number}
        root = make_sheet(data)
        self.assertEqual([n.get("data-mount-number") for n in root.iter() if n.get("data-mount-number")],
                         ["1", "2"])
        self.assertEqual(sum(n.get("data-key-icon") == FLAK for n in root.iter()), 1)
        self.assertEqual(sum(n.get("data-catalogue-id") == "shared-card-flak-cannon" for n in root.iter()), 1)
        self.assertTrue(any(n.tag == C.S+"use" for n in shared.export(FLAK, "card").iter()))
        self.assertFalse(any(n.get("id") == "telgar2172" for n in shared.export(FLAK, "card").iter()))

    def test_flak_card_uses_source_transcription(self):
        card = C.weapon_card_for({"id": FLAK, "weaponId": "flak-cannon"}, C.catalogue())
        self.assertEqual(card["matchBasis"], "reviewed-source")
        self.assertEqual(card["status"], "source-transcription")
        svg = C.component_library().shared.export(FLAK, "card")
        self.assertEqual(svg.get("data-source"), "League-2 Rev. 1, PDF page 85")
        self.assertTrue(any(n.tag == C.S+"use" for n in svg.iter()))

    def test_no_rebuilt_cards_or_missing_keys(self):
        entries = C.catalogue()
        with self.assertRaisesRegex(ValueError, "reviewed original"):
            C.weapon_attachment(entries[PULSE], entries, "weapon-record-medium-pulse-cannon")
        with self.assertRaisesRegex(ValueError, "Generated weapon cards"):
            C.fragment(entries["weapon-record-medium-pulse-cannon"])
        for option in (dict(componentKey=False), dict(autoWeaponCards=False)):
            with self.assertRaises(ValueError):
                C.compose({**plan(FLAK), **option})
        data = plan(PULSE)
        data["placements"][0]["geometry"] = {"capacity": 6}
        with self.assertRaisesRegex(ValueError, "geometry is disabled"):
            C.compose(data)

    def test_shared_component_and_card_tampering(self):
        for target, attribute in ((PULSE, "data-weapon-record"), (PULSE, "data-shared-component-id"),
                                  (PULSE, None), ("shared-card-medium-pulse-cannon", None)):
            root = C.compose(plan(PULSE))
            group = next(n for n in root.iter() if n.get("data-catalogue-id") == target)
            if attribute:
                group.set(attribute, "{}")
            else:
                next(group.iter(C.S+"path")).set("d", "M0 0")
            with self.assertRaises(ValueError):
                C.validate_template_sheet(root)


if __name__ == "__main__":
    unittest.main()
