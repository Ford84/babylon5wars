import unittest
from fractions import Fraction as F
from criticals import *

class CriticalTests(unittest.TestCase):
    def test_timing(self):
        self.assertEqual(eligible(7),1)
        self.assertEqual(eligible(0),0)
        self.assertEqual(eligible(7,destroyed=True),0)
        self.assertEqual(eligible(7,structure=True),0)
        self.assertEqual(eligible(7,overthrust=True),2)

    def test_tables(self):
        self.assertEqual(distribution(0,'sensor'),{0:F(14,20),1:F(4,20),2:F(2,20)})
        self.assertEqual(distribution(0,'reactor'),{0:F(10,20),2:F(4,20),4:F(4,20),8:F(2,20)})
        self.assertEqual(distribution(20,'sensor'),{2:F(2,20),3:F(4,20),4:F(14,20)})
        self.assertEqual(expected_loss(0,'sensor'),F(2,5))

    def test_mass(self):
        for d in range(51):
            for table in ('sensor','reactor'):
                self.assertEqual(sum(distribution(d,table).values()),1)

    def test_persistence_and_redundancy(self):
        self.assertEqual(detonation_chance(15,running=True),F(15,100))
        self.assertEqual(detonation_chance(15,running=False),0)
        self.assertEqual(surviving_output([8,4],[False,True]),8)
        self.assertEqual(surviving_output([8,4],[True,True]),0)

if __name__=='__main__': unittest.main()
