import unittest
from audit_baseline import audit


class BaselineTests(unittest.TestCase):
    def test_frozen_membership_and_release_boundary(self):
        result = audit()
        self.assertEqual(result["hulls"], 283)
        self.assertEqual(result["flight_profiles"], 25)
        self.assertEqual(result["excluded_scope_records"], 6)
        self.assertEqual(result["decision_scopes"], {"inventory only": 314})
        self.assertEqual(result["quantitative_releases"], 0)


if __name__ == "__main__":
    unittest.main()
