import importlib.util
import json
import pathlib
import subprocess
import unittest

ROOT=pathlib.Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("composer",ROOT/"scripts/scs-catalogue/compose.py")
C=importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)

class CriticalLinks(unittest.TestCase):
    def test_every_component_and_card_has_a_profile(self):
        registry=C.critical_registry()
        for e in C.catalogue().values():
            if e["kind"] not in ("ship-component","weapon-card"): continue
            link=C.critical_link(e)
            self.assertIn(link["tableId"],registry["profiles"],e["id"])
            if link["status"]=="ordinary":
                self.assertTrue(registry["profiles"][link["tableId"]]["rows"],e["id"])

    def test_browser_links_are_current(self):
        text=(C.CAT/"critical-browser.js").read_text()
        data=json.loads(text.removeprefix("window.SCS_CRITICAL_LINKS=").removesuffix(";\n"))
        self.assertEqual(data["profiles"],C.critical_registry()["profiles"])
        for e in C.catalogue().values():
            link=C.critical_link(e)
            if not link: continue
            expected=[link["tableId"],link.get("weaponId")]
            if link.get("candidateWeaponIds"): expected.append(link["candidateWeaponIds"])
            self.assertEqual(data["components"][e["id"]],expected,e["id"])

    def test_svg_links_and_tampering(self):
        import xml.etree.ElementTree as ET
        plan=json.loads((C.CAT/"templates/examples/standard-ship-plan.json").read_text())
        root=C.compose(plan)
        mount=next(n for n in root.iter() if n.get("data-catalogue-kind")=="ship-component")
        self.assertEqual(mount.get("data-critical-table-id"),"weapon-basic")
        self.assertTrue(C.validate_template_sheet(root)["valid"])
        mount.set("data-critical-table-id","sensor")
        with self.assertRaisesRegex(ValueError,"critical link mismatch"): C.validate_template_sheet(root)
        conditional=C.critical_details(C.catalogue()["interceptor-mount"])
        self.assertEqual(conditional["status"],"conditional")
        self.assertEqual(len(conditional["candidateWeaponIds"]),2)
        self.assertEqual(C.critical_link(C.catalogue()["regenerator"])["status"],"needs-review")

    def test_generated_registry_is_current(self):
        subprocess.run(["node","scripts/scs-catalogue/build-critical-links.mjs","--check"],cwd=ROOT,check=True)
        subprocess.run(["node","--test","tests/critical-catalogue.test.mjs"],cwd=ROOT,check=True,stdout=subprocess.PIPE)

if __name__=="__main__": unittest.main()
