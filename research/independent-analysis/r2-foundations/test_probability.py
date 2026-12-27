import unittest
from fractions import Fraction as F
from probability import (distribution, uniform, expectation, variance, advance,
                         sequence, independent_sum, probability)


class ProbabilityTests(unittest.TestCase):
    def test_validation(self):
        for bad in ({}, {0: -1, 1: 2}, {0: F(1, 2)}, {0: 0.5, 1: 0.5}):
            with self.assertRaises((ValueError, TypeError)):
                distribution(bad)
        with self.assertRaises(ValueError):
            uniform([1, 1])

    def test_two_independent_dice(self):
        d = uniform(range(1, 7))
        summed = independent_sum(d, d)
        self.assertEqual(summed[7], F(1, 6))
        self.assertEqual(expectation(summed, lambda x: x), 7)
        self.assertEqual(variance(summed, lambda x: x), F(35, 6))
        self.assertEqual(probability(summed, lambda x: x >= 10), F(1, 6))

    def test_conditional_sequence(self):
        initial = {0: 1}
        first = lambda x: {0: F(1, 2), 1: F(1, 2)}
        second = lambda x: {x: 1} if x == 0 else {1: F(1, 4), 2: F(3, 4)}
        history = sequence(initial, [first, second])
        self.assertEqual(history[-1], {0: F(1, 2), 1: F(1, 8), 2: F(3, 8)})
        self.assertEqual(len(history), 3)

    def test_order_matters(self):
        add = lambda x: {x + 1: 1}
        double = lambda x: {2 * x: 1}
        self.assertEqual(sequence({1: 1}, [add, double])[-1], {4: 1})
        self.assertEqual(sequence({1: 1}, [double, add])[-1], {3: 1})

    def test_absorbing_state_preserves_mass(self):
        kernel = lambda x: {2: 1} if x == 2 else {x: F(1, 2), 2: F(1, 2)}
        history = sequence({0: 1}, [kernel] * 4)
        self.assertEqual(history[-1], {0: F(1, 16), 2: F(15, 16)})
        self.assertTrue(all(sum(d.values()) == 1 for d in history))

    def test_invalid_kernel_rejected(self):
        with self.assertRaises(ValueError):
            advance({0: 1}, lambda _: {1: F(1, 2)})

    def test_unknown_reward_rejected(self):
        with self.assertRaises(TypeError):
            expectation({0: 1}, lambda _: None)


if __name__ == '__main__':
    unittest.main()
