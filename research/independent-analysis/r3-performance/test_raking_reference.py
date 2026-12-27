import unittest
from raking_reference import volleys


class RakingTests(unittest.TestCase):
    def test_compendium_example(self):
        self.assertEqual(volleys(25), [10, 10, 5])

    def test_boundaries(self):
        self.assertEqual(volleys(0), [])
        self.assertEqual(volleys(20), [10, 10])
        self.assertEqual(volleys(1), [1])
        with self.assertRaises(ValueError):
            volleys(-1)


if __name__ == "__main__":
    unittest.main()
