import unittest
from evidence_audit import audit, index


class EvidenceTests(unittest.TestCase):
    def test_frozen_scope(self):
        result = audit()
        self.assertEqual(result["decisions"], 314)
        self.assertEqual(result["scope_counts"],
                         {"inventory only": 283, "flight inventory only": 25, "excluded": 6})
        self.assertEqual(result["quantitative_releases"], 0)

    def test_duplicate_ids(self):
        with self.assertRaises(ValueError):
            index([{"id": "a"}, {"id": "a"}])


if __name__ == "__main__":
    unittest.main()
