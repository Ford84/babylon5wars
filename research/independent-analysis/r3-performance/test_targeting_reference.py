import unittest
from fractions import Fraction
from targeting_reference import threshold, ordinary_hit_probability


class TargetingTests(unittest.TestCase):
    def test_compendium_example(self):
        # Compendium PDF pp37–38 example includes a jammer preventing lock-on.
        t = threshold(15, 8, 4, 3, 5, 3, False)
        self.assertEqual(t, 18)
        self.assertEqual(ordinary_hit_probability(t), Fraction(9, 10))

    def test_rounding_and_lock(self):
        self.assertEqual(threshold(15, 0, 0, 0, 7, 3, True), 12)
        self.assertEqual(threshold(15, 0, 0, 0, 7, 3, False), 9)
        self.assertEqual(threshold(15, 0, 0, 0, 0, 3, False), 15)

    def test_scoped_boundaries(self):
        self.assertEqual(ordinary_hit_probability(1), Fraction(1, 20))
        self.assertEqual(ordinary_hit_probability(20), 1)
        for t in (0, 21):
            with self.assertRaises(ValueError):
                ordinary_hit_probability(t)
        with self.assertRaises(ValueError):
            threshold(15, 0, 0, 0, -1, 3, True)


if __name__ == "__main__":
    unittest.main()
