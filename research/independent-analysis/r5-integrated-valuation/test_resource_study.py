import unittest
from fractions import Fraction as F
from resource_study import evaluate

class ResourceTests(unittest.TestCase):
    def setUp(self):
        self.row=dict(turn=F(2,3),delay=F(1,2),accel=3,eff=2,surplus=4)

    def test_shared_budget(self):
        x=evaluate(self.row,speed=9,speed_change=1,free_thrust=7)
        self.assertEqual((x['turn_thrust'],x['turn_delay'],x['thrust_demand'],x['extra_power_needed'],x['balance']),(6,5,9,4,0))
        self.assertTrue(x['feasible'])
        self.assertFalse(evaluate(self.row,speed=9,speed_change=1,free_thrust=7,reactor_loss=1)['feasible'])

    def test_limits(self):
        x=evaluate(self.row,speed=0,speed_change=0,free_thrust=0)
        self.assertEqual((x['turn_thrust'],x['turn_delay'],x['extra_power_needed']),(1,0,2))
        with self.assertRaises(ValueError): evaluate(self.row,speed=-1,speed_change=0,free_thrust=0)

    def test_monotone(self):
        for n in range(20):
            a=evaluate(self.row,speed=9,speed_change=1,free_thrust=n)
            b=evaluate(self.row,speed=9,speed_change=1,free_thrust=n+1)
            self.assertLessEqual(b['extra_power_needed'],a['extra_power_needed'])


    def test_boundary(self):
        for speed in range(20):
            for free in range(20):
                a=evaluate(self.row,speed=speed,speed_change=1,free_thrust=free)
                self.assertEqual(a['feasible'],a['balance']>=0)
                self.assertEqual(a['extra_power_needed'],2*max(0,a['thrust_demand']-free))

if __name__=='__main__': unittest.main()
