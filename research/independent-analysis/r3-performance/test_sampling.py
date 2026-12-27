import unittest
from fractions import Fraction as F
from sampling import sample, bounded_mean_interval, paired_differences


class SamplingTests(unittest.TestCase):
    def test_reproducibility_and_support(self):
        masses = {0: "1/4", 2: "3/4"}
        first = list(sample(masses, 100, 23))
        self.assertEqual(first, list(sample(masses, 100, 23)))
        self.assertEqual(set(first), {0, 2})
        self.assertEqual(list(sample({3: 1}, 4, 0)), [3] * 4)

    def test_interval_and_bounds(self):
        mean, low, high = bounded_mean_interval([0, 1] * 50, 0, 1)
        self.assertEqual(mean, F(1, 2))
        self.assertLess(low, 0.5)
        self.assertGreater(high, 0.5)
        self.assertEqual(bounded_mean_interval([2, 2], 2, 2), (2, 2.0, 2.0))
        for values, lo, hi in (([], 0, 1), ([2], 0, 1), ([0], 1, 0)):
            with self.assertRaises(ValueError):
                bounded_mean_interval(values, lo, hi)

    def test_invalid_sampling(self):
        with self.assertRaises(ValueError):
            list(sample({0: 1}, 0, 1))
        with self.assertRaises(ValueError):
            bounded_mean_interval([0], 0, 1, alpha=1)

    def test_paired_differences(self):
        self.assertEqual(paired_differences([(2, 1), (1, 2)]), [1, -1])
        with self.assertRaises(ValueError):
            paired_differences([(1,)])


if __name__ == "__main__":
    unittest.main()
