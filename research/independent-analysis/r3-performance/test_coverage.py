import unittest
from fractions import Fraction as F
from coverage_check import coverage


class CoverageTests(unittest.TestCase):
    def test_exact_coverage_grid(self):
        for n in (5, 10, 30):
            for p in (F(0), F(1, 10), F(1, 2), F(9, 10), F(1)):
                with self.subTest(n=n, p=p):
                    self.assertGreaterEqual(coverage(n, p, 0.05), F(95, 100))

    def test_invalid(self):
        with self.assertRaises(ValueError):
            coverage(0, "1/2", 0.05)
        with self.assertRaises(ValueError):
            coverage(5, 2, 0.05)


if __name__ == "__main__":
    unittest.main()
