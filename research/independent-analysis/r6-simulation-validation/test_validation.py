import unittest
from fractions import Fraction as F
from validation import binomial_coverage, heldout_plan, run
from experiment import exact

class UncertaintyTests(unittest.TestCase):
    def test_coverage(self):
        for p in (F(1,10),F(1,4),F(1,2),F(3,4),F(9,10)):
            for n in (100,500,2000):
                self.assertGreaterEqual(binomial_coverage(n,p),.95-1e-12)

    def test_sensitivity(self):
        base=exact(3,5,F(1,10),F(1,5))
        self.assertLess(exact(3,5,F(1,5),F(1,5)),base)
        self.assertLess(exact(3,5,F(1,10),F(1,3)),base)
        self.assertGreater(exact(4,5,F(1,10),F(1,5)),base)

    def test_plan_frozen(self):
        self.assertEqual(len(heldout_plan()),12)
        self.assertEqual([x['seed'] for x in heldout_plan()],list(range(6101,6113)))

    def test_heldout_coverage(self):
        result=run()
        self.assertTrue(all(x['interval_covers'] for x in result['heldout']))
        self.assertTrue(all(x['meets_bound'] for x in result['coverage']))

if __name__=='__main__': unittest.main()
