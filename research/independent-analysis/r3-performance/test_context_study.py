import json
import unittest
from pathlib import Path
from context_study import run


class ContextStudyTests(unittest.TestCase):
    def test_sensitivity(self):
        spec = json.loads(Path(__file__).with_name("context-study.json").read_text())
        results = run(spec)
        self.assertEqual([r["summaries"]["A"]["mean"] for r in results], ["13/4", "5/2", "7/4"])
        self.assertEqual([r["summaries"]["B"]["mean"] for r in results], ["9/4", "5/2", "11/4"])

    def test_population_restriction(self):
        with self.assertRaises(ValueError):
            run({"schema": "r3-context-reference-v1", "population": "catalogue"})


if __name__ == "__main__":
    unittest.main()
