import unittest
from fractions import Fraction as F
from experiment import exact, experiment, run

class ExperimentTests(unittest.TestCase):
    def test_limits(self):
        self.assertEqual(exact(2,0,F(1),F(1)),1)
        self.assertEqual(exact(2,3,F(1),F(0)),0)
        self.assertEqual(exact(2,1,F(0),F(1,5)),F(24,25))

    def test_shared(self):
        self.assertEqual(exact(2,2,F(1,2),0),F(1,4))
        self.assertEqual(exact(1,3,F(1,10),F(1,5)),F(18,25)**3)

    def test_reproducible(self):
        args=(2,3,F(1,10),F(1,9))
        self.assertEqual(experiment(*args,samples=1000,seed=7),
                         experiment(*args,samples=1000,seed=7))

    def test_frozen_plan(self):
        rows=run()
        self.assertEqual(len(rows),4)
        self.assertEqual(sum(r['split']=='held-out' for r in rows),2)
        self.assertTrue(all(r['covered'] for r in rows))

    def test_invalid(self):
        with self.assertRaises(ValueError): exact(0,2,0,0)
        with self.assertRaises(ValueError): experiment(1,1,0,0,samples=0,seed=1)

if __name__=='__main__': unittest.main()
