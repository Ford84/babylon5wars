import unittest
from fractions import Fraction as F
from initiative import initiative_order


class InitiativeTests(unittest.TestCase):
    def test_symmetric_roll_off(self):
        self.assertEqual(initiative_order(0, 0),
                         {"A moves last": F(1, 2), "B moves last": F(1, 2)})

    def test_bonus_tie_break(self):
        self.assertEqual(initiative_order(1, 0)["A moves last"], F(229, 400))

    def test_reversal_and_translation(self):
        p = initiative_order(3, -2)["A moves last"]
        self.assertEqual(p + initiative_order(-2, 3)["A moves last"], 1)
        self.assertEqual(p, initiative_order(13, 8)["A moves last"])

    def test_deterministic_limits(self):
        self.assertEqual(initiative_order(20, 0), {"A moves last": 1})
        self.assertEqual(initiative_order(0, 20), {"B moves last": 1})

    def test_invalid_bonuses(self):
        with self.assertRaises(TypeError):
            initiative_order(True, 0)


if __name__ == "__main__":
    unittest.main()
