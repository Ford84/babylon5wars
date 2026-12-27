import json
import unittest
from pathlib import Path
from fractions import Fraction
from initiative import initiative_order


class InitiativeStudyTests(unittest.TestCase):
    def test_frozen_reference_cases(self):
        study = json.loads(Path(__file__).with_name("initiative-scenarios.json").read_text())
        self.assertEqual(study["schema"], "r2-initiative-study-v1")
        for case in study["cases"]:
            with self.subTest(case=case["id"]):
                actual = initiative_order(case["bonus_a"], case["bonus_b"])
                self.assertEqual(actual.get("A moves last", 0), Fraction(case["expected"]))

    def test_independent_closed_form(self):
        for difference in range(1, 20):
            # Losing pairs form a triangle below the tie-winning boundary.
            expected = 1 - Fraction((19 - difference) * (20 - difference), 800)
            self.assertEqual(initiative_order(difference, 0)["A moves last"], expected)


if __name__ == "__main__":
    unittest.main()
