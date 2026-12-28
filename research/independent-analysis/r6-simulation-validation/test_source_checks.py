import unittest
from fractions import Fraction as F
from source_checks import published, movement

class SourceChecks(unittest.TestCase):
    def test_published_examples(self):
        for name,(actual,expected) in published().items():
            with self.subTest(example=name): self.assertEqual(actual,expected)

    def test_recalculation(self):
        r=movement(6,F(2,3),F(1,2),3,2,4,3)
        self.assertEqual(r['thrust_demand'],10)
        self.assertEqual(r['extra_power_needed'],18)

    def test_zero_speed(self):
        r=movement(0,F(2,3),F(1,2),0,2,0,3)
        self.assertEqual((r['turn_thrust'],r['turn_delay']),(1,0))

if __name__=='__main__': unittest.main()
