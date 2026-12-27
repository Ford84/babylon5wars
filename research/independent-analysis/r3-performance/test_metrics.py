import unittest
from fractions import Fraction as F
from metrics import numeric_distribution, quantile, summary, dominates, covariance


class MetricTests(unittest.TestCase):
    def test_summary(self):
        result = summary({0: "1/4", 1: "1/2", 2: "1/4"}, 2)
        self.assertEqual(result, dict(mean=1, variance=F(1, 2), at_or_above=F(1, 4),
                                      median=1, minimum=0, maximum=2))

    def test_quantile_boundaries(self):
        masses = {1: "1/2", 3: "1/2"}
        self.assertEqual(quantile(masses, 0), 1)
        self.assertEqual(quantile(masses, "1/2"), 1)
        self.assertEqual(quantile(masses, 1), 3)
        for q in ("-1/2", "3/2"):
            with self.assertRaises(ValueError):
                quantile(masses, q)

    def test_dominance_and_crossing(self):
        self.assertTrue(dominates({2: 1}, {1: 1}))
        self.assertTrue(dominates({1: 1}, {1: 1}))
        self.assertFalse(dominates({0: "1/2", 2: "1/2"}, {1: 1}))
        self.assertFalse(dominates({1: 1}, {0: "1/2", 2: "1/2"}))

    def test_joint_dependence(self):
        self.assertEqual(covariance({(0, 0): "1/2", (1, 1): "1/2"}), F(1, 4))
        self.assertEqual(covariance({(0, 1): "1/2", (1, 0): "1/2"}), F(-1, 4))
        with self.assertRaises(ValueError):
            covariance({0: 1})

    def test_invalid_and_equivalent_values(self):
        self.assertEqual(numeric_distribution({"1": "1/2", 1: "1/2"}), {1: 1})
        with self.assertRaises(ValueError):
            summary({0: "1/2"}, 0)
        with self.assertRaises(TypeError):
            summary({0: 1}, 0.5)


if __name__ == "__main__":
    unittest.main()
