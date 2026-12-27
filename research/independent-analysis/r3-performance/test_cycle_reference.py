import unittest
from cycle_reference import next_ready

class CycleTests(unittest.TestCase):
    def test_compendium_examples(self):
        self.assertEqual(next_ready(5, 4), 9)
        self.assertEqual(next_ready(5, 4, [6]), 10)

    def test_reject_unreviewed(self):
        with self.assertRaises(ValueError):
            next_ready(5, 1)
        with self.assertRaises(ValueError):
            next_ready(5, 4, [4])
