import unittest
from fractions import Fraction as F
from fleet_accounting import fleet, independent_budget

class FleetTests(unittest.TestCase):
    def setUp(self):
        self.h={'a':dict(turn=F(2,3),delay=F(1,2),accel=3,eff=2,surplus=4),
                'b':dict(turn=F(1,2),delay=F(1,3),accel=2,eff=2,surplus=10)}

    def test_no_transfer(self):
        r=fleet(self.h,{'one':'a','two':'b'},speed=9,change=1,free=7,loss=1,other=0)
        self.assertEqual(r['total_shortfall'],1)
        self.assertEqual(r['unused_surplus'],9)
        self.assertFalse(r['all_feasible'])

    def test_repeat_instances(self):
        r=fleet(self.h,{'one':'a','two':'a'},speed=9,change=1,free=7,loss=1,other=0)
        self.assertEqual(r['total_shortfall'],2)

    def test_oracle_grid(self):
        for row in self.h.values():
            for speed in range(16):
                from resource_study import evaluate
                for free in range(12):
                    r=evaluate(row,speed=speed,speed_change=1,free_thrust=free,reactor_loss=2,other_power=1)
                    self.assertEqual(r['balance'],independent_budget(row,speed,1,free,2,1))

    def test_empty(self):
        r=fleet(self.h,{},speed=0,change=0,free=0,loss=0,other=0)
        self.assertEqual(r['total_shortfall'],0)
        self.assertEqual(r['feasible_count'],0)

if __name__=='__main__': unittest.main()
