import unittest
from fractions import Fraction as F
from vorchan_reference import printed_damage, report


class SourceReferenceTests(unittest.TestCase):
    def test_printed_distribution(self):
        d = printed_damage()
        self.assertEqual(set(d), set(range(5, 15)))
        self.assertEqual(sum(d.values()), 1)
        self.assertTrue(all(p == F(1, 10) for p in d.values()))
        self.assertEqual(report()["mean"], F(19, 2))
        self.assertEqual(report()["variance"], F(33, 4))
        self.assertEqual(report()["at_or_above"], F(1, 2))


if __name__ == "__main__":
    unittest.main()
