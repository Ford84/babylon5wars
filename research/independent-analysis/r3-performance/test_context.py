import unittest
from fractions import Fraction as F
from context import mixture, decomposition
from probability import variance


class ContextTests(unittest.TestCase):
    def test_total_variance(self):
        weights = {"first": "1/2", "second": "1/2"}
        conditional = {"first": {0: "1/2", 2: "1/2"}, "second": {3: 1}}
        mean, within, between = decomposition(weights, conditional)
        self.assertEqual((mean, within, between), (2, F(1, 2), 1))
        self.assertEqual(variance(mixture(weights, conditional), lambda x: x), within + between)

    def test_weight_sensitivity(self):
        conditional = {"first": {0: 1}, "second": {4: 1}}
        self.assertEqual(decomposition({"first": "3/4", "second": "1/4"}, conditional),
                         (1, 0, 3))
        self.assertEqual(decomposition({"first": "1/4", "second": "3/4"}, conditional),
                         (3, 0, 3))

    def test_missing_context_rejected(self):
        with self.assertRaises(ValueError):
            mixture({"first": "1/2", "second": "1/2"}, {"first": {0: 1}})


if __name__ == "__main__":
    unittest.main()
