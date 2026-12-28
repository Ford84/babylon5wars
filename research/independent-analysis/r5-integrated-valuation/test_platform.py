import unittest
from fractions import Fraction as F
from platform_validation import trajectory, manifest
from resource_study import evaluate, IDS

class PlatformTests(unittest.TestCase):
    def setUp(self):
        self.row=dict(turn=F(2,3),delay=F(1,2),accel=3,eff=2,surplus=4)

    def test_trajectory(self):
        r=trajectory(self.row,speed=9,change=1,free_thrust=7,losses=[0,1,2],
                     competing=[0,0,0],section=10,damage=[2,5,12],protection=3)
        self.assertEqual([x['balance'] for x in r],[0,-1,-2])
        self.assertEqual([x['section_remaining'] for x in r],[10,8,0])
        self.assertEqual([x['budget_feasible'] for x in r],[True,False,False])

    def test_boundary(self):
        for loss in range(8):
            r=trajectory(self.row,speed=9,change=1,free_thrust=7,losses=[loss],
                         competing=[0],section=10,damage=[0],protection=0)[0]
            self.assertEqual(r['balance'],evaluate(self.row,speed=9,speed_change=1,
                             free_thrust=7,reactor_loss=loss)['balance'])

    def test_manifest_separation(self):
        records=[dict(id=i,hangar=dict(fighters=4,shuttles=2)) for i in IDS]
        m=manifest(records)
        self.assertEqual(m[IDS[0]],dict(fighters=4,shuttles=2,flyers=None))
        self.assertNotIn('capacity',m[IDS[0]])

    def test_reject_mismatched_horizon(self):
        with self.assertRaises(ValueError):
            trajectory(self.row,speed=9,change=0,free_thrust=6,losses=[0],
                       competing=[],section=10,damage=[0],protection=0)

if __name__=='__main__': unittest.main()

class SharedDependencyTests(unittest.TestCase):
    def test_common_loss(self):
        from degradation import study
        rows=study([(2,4),(2,4)],2,3,F(1,2),0)
        self.assertEqual([r['expected_capacity'] for r in rows],[4,2,1])
        self.assertEqual([r['any_available'] for r in rows],[1,F(1,2),F(1,4)])
