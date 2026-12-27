import json
import unittest
from pathlib import Path
from reference_study import run


class ReferenceStudyTests(unittest.TestCase):
    def test_frozen_study(self):
        spec = json.loads(Path(__file__).with_name("reference-study.json").read_text())
        result = run(spec)
        self.assertEqual(result, run(spec))
        self.assertEqual([g["exact"]["mean"] for g in result["groups"]], ["1", "1"])
        self.assertEqual([g["exact"]["variance"] for g in result["groups"]], ["1/2", "1"])
        self.assertFalse(result["A_dominates_B"])
        self.assertFalse(result["B_dominates_A"])
        self.assertTrue(all(g["exact_mean_in_interval"] for g in result["groups"]))

    def test_reject_catalogue_population(self):
        with self.assertRaises(ValueError):
            run({"schema": "r3-synthetic-study-v1", "population": "starship"})


if __name__ == "__main__":
    unittest.main()
