import unittest
from dataclasses import replace
from fractions import Fraction as F
from integrated import State, step, survival_independent

class IntegratedTests(unittest.TestCase):
    def setUp(self):
        self.s=State(12,2,(('a',3,False),('b',5,True)),((8,6,True),(4,4,True)),9,20)

    def test_shared_budget(self):
        s,left,ew=step(self.s,off=('a',),purchases=(1,0),spent=(4,),sensor_losses=(0,0))
        self.assertEqual((left,ew),(0,11))
        with self.assertRaises(ValueError):
            step(self.s,off=('a',),purchases=(1,0),spent=(5,),sensor_losses=(0,0))
        with self.assertRaises(ValueError):
            step(self.s,off=('b',),purchases=(0,0),sensor_losses=(0,0))

    def test_persistence(self):
        s,_,_=step(self.s,purchases=(0,0),sensor_losses=(2,0),section_damage=6,reactor_loss=3)
        self.assertEqual((s.sensors[0],s.section_boxes,s.reactor_loss),((8,4,True),14,5))
        t,_,ew=step(s,purchases=(0,0),sensor_losses=(0,0))
        self.assertEqual((t.section_boxes,ew),(14,8))

    def test_shutdown(self):
        s,_,ew=step(replace(self.s,reactor_loss=30),purchases=(),sensor_losses=())
        self.assertFalse(s.reactor_running)
        self.assertEqual(ew,0)
        with self.assertRaises(ValueError):
            step(s,purchases=(1,0),sensor_losses=(0,0))

    def test_dependence_boundary(self):
        self.assertEqual(survival_independent([F(1,2),F(1,2)]),F(3,4))
        self.assertEqual(survival_independent([]),0)
        with self.assertRaises(ValueError): survival_independent([2])

    def test_conservation_grid(self):
        for surplus in range(16):
            s=replace(self.s,surplus=surplus,reactor_loss=0)
            for spend in range(20):
                if spend<=surplus:
                    _,left,_=step(s,purchases=(0,0),spent=(spend,),sensor_losses=(0,0))
                    self.assertEqual(left+spend,surplus)
                else:
                    with self.assertRaises(ValueError):
                        step(s,purchases=(0,0),spent=(spend,),sensor_losses=(0,0))

    def test_cross_model_boundaries(self):
        from criticals import distribution
        from movement import thrust, acceleration
        from protection import shielded_total, bulkhead
        s,left,ew=step(self.s,purchases=(0,0),sensor_losses=(0,0),spent=(6,))
        self.assertEqual(left,4)
        self.assertEqual(thrust(2,left,2),4)
        self.assertEqual(acceleration(2,2),4)
        penetrating=shielded_total(12,[3])-5
        self.assertEqual(bulkhead(penetrating,3,use=True),(3,1))
        self.assertEqual(sum(distribution(4,'reactor').values()),1)
