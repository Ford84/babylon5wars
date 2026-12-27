import unittest
from fractions import Fraction
from pulse_reference import distribution, expected_pulses


class PulseTests(unittest.TestCase):
    def test_hit_five_example(self):
        # Threshold 1 gives one hit-roll outcome, equally likely 1..5 volleys.
        d = distribution(1, 4, 6)
        self.assertEqual(d[0], Fraction(19, 20))
        self.assertEqual(d[1], Fraction(1, 100))
        self.assertEqual(expected_pulses(1, 4, 6), Fraction(3, 20))

    def test_cap_and_probability(self):
        d = distribution(20, 4, 6)
        self.assertEqual(sum(d.values()), 1)
        self.assertEqual(max(d), 6)
        self.assertEqual(d.get(0, 0), 0)
        self.assertGreater(d[6], 0)

    def test_invalid(self):
        for values in ((0, 4, 6), (21, 4, 6), (10, 0, 6), (10, 4, 0)):
            with self.assertRaises(ValueError):
                distribution(*values)


if __name__ == "__main__":
    unittest.main()
