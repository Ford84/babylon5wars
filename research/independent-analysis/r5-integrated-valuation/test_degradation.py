import unittest
from fractions import Fraction as F
from degradation import transition, study, report

class DegradationTests(unittest.TestCase):
    def test_mass(self):
        for n in range(5):
            for mask in range(2**n):
                law=transition(mask,n,F(1,5),F(1,3))
                self.assertEqual(sum(law.values()),1)
                self.assertTrue(all((k & mask)==k for k in law))

    def test_no_loss(self):
        rows=study([(2,4),(2,4)],4,4,0,0)
        self.assertEqual([r['expected_capacity'] for r in rows],[8]*4)
        self.assertEqual([r['any_available'] for r in rows],[1]*4)

    def test_common_failure(self):
        rows=study([(2,4),(2,4)],4,3,F(1,2),0)
        self.assertEqual([r['any_available'] for r in rows],[1,F(1,2),F(1,4)])
        self.assertEqual([r['expected_capacity'] for r in rows],[8,4,2])

    def test_independent_formula(self):
        rows=study([(2,4),(2,4)],2,4,0,F(1,2))
        for row in rows:
            survival=F(1,2)**(row['turn']-1)
            self.assertEqual(row['any_available'],1-(1-survival)**2)
            self.assertEqual(row['expected_capacity'],4*row['any_available'])

    def test_shared_budget(self):
        low=study([(2,4),(2,4)],2,3,0,F(1,2))
        high=study([(2,4),(2,4)],4,3,0,F(1,2))
        self.assertEqual(low[0]['expected_capacity'],4)
        self.assertEqual(high[0]['expected_capacity'],8)
        self.assertEqual(low[2]['expected_capacity'],F(7,4))

    def test_sensitivity(self):
        self.assertEqual(len(report()),18)
        for c in (F(0),F(1,10),F(1,4)):
            rows=study([(2,4),(2,4)],4,5,c,F(1,10))
            self.assertTrue(all(a['expected_capacity']>=b['expected_capacity'] for a,b in zip(rows,rows[1:])))

if __name__=='__main__': unittest.main()

class DependenceTests(unittest.TestCase):
    def test_matched_marginals(self):
        from degradation import matched_marginals
        rows=matched_marginals()
        self.assertEqual(len(rows),3)
        for r in rows:
            self.assertEqual(r['common']+(1-r['common'])*r['local'],F(1,5))
        self.assertEqual(rows[0]['rows'][1]['any_available'],F(24,25))
        self.assertEqual(rows[-1]['rows'][1]['any_available'],F(4,5))
        self.assertEqual(rows[0]['rows'][1]['expected_capacity'],F(96,25))
        self.assertEqual(rows[-1]['rows'][1]['expected_capacity'],F(16,5))
