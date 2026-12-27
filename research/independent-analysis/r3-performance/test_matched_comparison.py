import unittest
from fractions import Fraction
from matched_comparison import scenario


class MatchedComparisonTests(unittest.TestCase):
    def test_range_five_against_hand_calculation(self):
        values = scenario(5)
        self.assertEqual(values["primus_battle_laser"]["threshold"], 18)
        self.assertEqual(values["primus_battle_laser"]["mean_unmitigated"], Fraction(153, 5))
        self.assertEqual(values["omega_heavy_laser"]["threshold"], 17)
        self.assertEqual(values["omega_heavy_laser"]["mean_unmitigated"], Fraction(357, 10))
        self.assertEqual(values["omega_heavy_laser"], values["gquan_heavy_laser"])

    def test_range_penalty(self):
        values = scenario(9)
        self.assertEqual(values["primus_battle_laser"]["threshold"], 17)
        self.assertEqual(values["omega_heavy_laser"]["threshold"], 16)


if __name__ == "__main__":
    unittest.main()
