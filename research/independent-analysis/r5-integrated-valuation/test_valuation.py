import unittest
from fractions import Fraction as F
from valuation import *

class ValuationTests(unittest.TestCase):
    def test_budget(self):
        self.assertEqual(available_capacity([(3,5),(3,5)],power=3),5)
        self.assertEqual(available_capacity([(3,5),(3,5)],power=6),10)
        self.assertEqual(available_capacity([(0,2),(2,3)],power=0),2)

    def test_joint_states(self):
        self.assertEqual(expected_capacity([(F(1,2),[(2,4)],2),(F(1,2),[],2)]),2)
        with self.assertRaises(ValueError): expected_capacity([(F(1,2),[],0)])

    def test_interactions(self):
        def value(s): return min(1,len(s))
        self.assertEqual(interaction(value,[],['a'],['b']),-1)
        def complement(s): return int({'a','b'}<=s)
        self.assertEqual(interaction(complement,[],['a'],['b']),1)
        with self.assertRaises(ValueError): interaction(value,[],['a'],['a'])

    def test_limits(self):
        with self.assertRaises(ValueError): available_capacity([(1,-1)],power=2)
        with self.assertRaises(ValueError): available_capacity([],power=-1)
        self.assertEqual(available_capacity([],power=5),0)

if __name__=='__main__': unittest.main()
