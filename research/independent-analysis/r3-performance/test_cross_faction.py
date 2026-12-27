import unittest
from fractions import Fraction as F
from cross_faction import compare, roll_distribution


class CrossFactionTests(unittest.TestCase):
    def test_analytic_means_and_variances(self):
        result = compare()
        self.assertEqual([result[k]["mean"] for k in result],
                         [F(19, 2), F(23, 2), 34, 42])
        self.assertEqual([result[k]["variance"] for k in result],
                         [F(33, 4), F(33, 4), 33, 33])

    def test_support_and_mass(self):
        result = roll_distribution(4, 20)
        self.assertEqual((min(result), max(result), sum(result.values())), (24, 60, 1))


if __name__ == "__main__":
    unittest.main()
