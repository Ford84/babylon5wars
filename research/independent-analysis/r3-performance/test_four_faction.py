import unittest
from fractions import Fraction
from four_faction import distribution, references


class FourFactionTests(unittest.TestCase):
    def test_independently_calculated_means(self):
        actual = references()
        self.assertEqual(actual["minbari_fusion_cannon"]["mean"], Fraction(29, 2))
        self.assertEqual(actual["minbari_neutron_laser"]["mean"], 37)
        self.assertEqual(actual["narn_heavy_laser"]["mean"], 42)
        self.assertEqual(actual["narn_twin_array"], actual["centauri_twin_array"])

    def test_limits_and_mass(self):
        d = distribution(4, 15)
        self.assertEqual((min(d), max(d), sum(d.values())), (19, 55, 1))
        with self.assertRaises(ValueError):
            distribution(0, 1)


if __name__ == "__main__":
    unittest.main()
