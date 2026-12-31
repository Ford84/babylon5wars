import hashlib
import importlib.util
import json
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CAT = ROOT / "assets/scs-catalogue"
S = "{http://www.w3.org/2000/svg}"
spec = importlib.util.spec_from_file_location(
    "component_library", ROOT / "scripts/scs-catalogue/component-library.py")
library = importlib.util.module_from_spec(spec)
spec.loader.exec_module(library)


class CardApprovalTests(unittest.TestCase):
    def test_approved_custom_cards_are_vector_and_bound_to_weapons(self):
        custom = json.loads((CAT / "custom-artwork.json").read_text())
        cards = json.loads((CAT / custom["approvedCardRegister"]).read_text())
        weapons = json.loads((CAT / "weapon-records.json").read_text())
        expected = {
            "weapon:confederation-mk-viii-interceptor": "Damage: 2D10+2",
            "weapon:confederation-mk-xii-interceptor": "Damage: 2D10+4",
            "weapon:confederation-mk-xviii-phaser": "Damage: 3D10+15",
            "weapon:confederation-photon-torpedo": "Damage: 2X+10",
        }
        self.assertEqual(set(cards), set(expected))
        for key, card in cards.items():
            with self.subTest(key=key):
                raw = (CAT / card["file"]).read_bytes()
                self.assertEqual(hashlib.sha256(raw).hexdigest(), card["sha256"])
                self.assertEqual(card["status"], "user-approved-custom")
                self.assertIn(key.removeprefix("weapon:"), weapons)
                root = ET.fromstring(raw)
                library.require_vectors(root)
                self.assertTrue(any(n.get("data-text") == expected[key] for n in root.iter()))
                self.assertGreater(len(list(root.iter(S + "path"))), 5)
                self.assertTrue(card["sourceCardElements"])
        self.assertEqual(custom["sourceComponentIcons"]["weapon:confederation-photon-torpedo"],
                         "weapon:federation-photon-torpedo")
        owner = library.ComponentLibrary()
        lib = owner.shared
        entries = dict(owner.entries)
        lib.register(entries)
        for key, card in cards.items():
            with self.subTest(key=key):
                entry = entries["shared-card-" + key[7:]]
                self.assertEqual(entry["matchBasis"], "user-approved-custom")
                self.assertEqual(entry["sha256"], card["sha256"])
                library.require_vectors(lib.export(key, "card"))
                # Card approval does not approve a reconstructed ship grid.
                with self.assertRaisesRegex(ValueError, "reconstructed damage grid"):
                    lib.export(key, "component")

    def test_approved_cards_place_and_validate_on_standard_sheet(self):
        spec = importlib.util.spec_from_file_location("composer", ROOT / "scripts/scs-catalogue/compose.py")
        composer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(composer)
        custom = json.loads((CAT / "custom-artwork.json").read_text())
        cards = json.loads((CAT / custom["approvedCardRegister"]).read_text())
        for key in cards:
            with self.subTest(key=key):
                plan = json.loads((CAT / "templates/examples/standard-ship-plan.json").read_text())
                plan.pop("componentGeometry", None)
                plan["placements"] = [{"id": "shared-card-" + key[7:], "region": "weaponCards"}]
                sheet = composer.compose(plan)
                self.assertTrue(composer.validate_template_sheet(sheet)["valid"])
                groups = [n for n in sheet.iter() if n.get("data-weapon-card-id") == "shared-card-" + key[7:]]
                self.assertEqual(len(groups), 1)
