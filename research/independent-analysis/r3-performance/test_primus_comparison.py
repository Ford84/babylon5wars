import unittest
from fractions import Fraction as F
from primus_comparison import damage, compare


class PrimusComparisonTests(unittest.TestCase):
    def test_four_dice(self):
        d = damage(4, 12)
        self.assertEqual((min(d), max(d)), (16, 52))
        self.assertEqual(sum(d.values()), 1)
        self.assertEqual(d[16], F(1, 10000))
        self.assertEqual(d[52], F(1, 10000))
        self.assertEqual(compare()["battle_laser"]["mean"], 34)
        self.assertEqual(compare()["battle_laser"]["variance"], 33)

    def test_one_die(self):
        self.assertEqual(compare()["twin_array"]["mean"], F(19, 2))
        self.assertEqual(compare()["twin_array"]["variance"], F(33, 4))


if __name__ == "__main__":
    unittest.main()
