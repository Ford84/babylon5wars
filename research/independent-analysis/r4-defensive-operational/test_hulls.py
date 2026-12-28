import unittest
from fractions import Fraction
from hulls import SHEETS

class HullTests(unittest.TestCase):
    def test_reference_costs(self):
        expected={'earth':(9,9),'primus':(6,6),'vorchan':(5,3),'sharlin':(12,9),'gquan':(6,6)}
        for ident,(_,_,tc,td,*_) in SHEETS.items():
            key=next(k for k in expected if k in ident)
            from math import ceil
            self.assertEqual((max(1,ceil(9*Fraction(*tc))),ceil(9*Fraction(*td))),expected[key])

    def test_power_constraints(self):
        for ident,(_,_,tc,td,acc,piv,roll,eff,extra,init,defence) in SHEETS.items():
            self.assertGreater(acc,0)
            self.assertEqual(len(piv),2)
            self.assertEqual(len(roll),2)
            self.assertGreater(eff[0],0)
            self.assertGreater(eff[1],0)
            self.assertEqual(len(SHEETS[ident][1]),64)

if __name__=='__main__': unittest.main()
