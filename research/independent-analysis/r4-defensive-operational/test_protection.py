import unittest
from protection import *

class ProtectionTests(unittest.TestCase):
    def test_shield(self):
        self.assertEqual(shielded_total(12,[3]),9)
        self.assertEqual(shielded_total(12,[3,5]),7)
        self.assertEqual(shielded_total(30,[2]),28)
        self.assertEqual(separate_totals([10,10,10],[2]),[8,8,8])
        self.assertEqual(shielded_total(1,[5]),0)

    def test_bulkhead(self):
        self.assertEqual(bulkhead(6,4,use=True),(4,2))
        self.assertEqual(bulkhead(2,4,use=True),(2,0))
        self.assertEqual(bulkhead(6,4,use=False),(0,6))

    def test_adaptive(self):
        self.assertEqual(armour_value(5,3,permanent_reduction=3),5)
        self.assertEqual(adaptive_budget(8,{'a':3,'b':4}),1)
        with self.assertRaises(ValueError): adaptive_budget(3,{'a':4})

    def test_conservation(self):
        for damage in range(40):
            for boxes in range(12):
                a,b=bulkhead(damage,boxes,use=True)
                self.assertEqual(a+b,damage)
                self.assertLessEqual(a,boxes)
        with self.assertRaises(ValueError): shielded_total(-1,[2])

if __name__=='__main__':
    unittest.main()
