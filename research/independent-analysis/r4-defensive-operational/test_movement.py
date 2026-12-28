import unittest
from fractions import Fraction as F
from movement import *

class MovementTests(unittest.TestCase):
    def test_examples(self):
        self.assertEqual(acceleration(3,2),6)
        self.assertEqual(turn(6,F(2,3),F(1,2)),(4,3))
        self.assertEqual(turn(17,F(1,3),F(1,2)),(6,9))
        self.assertEqual(turn(0,F(1,3),F(1,2)),(1,0))

    def test_delay(self):
        self.assertEqual(remaining_delay(15,F(1,2),5),3)
        self.assertEqual(remaining_delay(15,F(1,2),5,satisfied=True),0)

    def test_budget(self):
        self.assertEqual(thrust(12,9,3),15)
        self.assertEqual(thrust(12,9,3,engine_online=False),0)
        self.assertEqual(overthrust(4,5),1)
        with self.assertRaises(ValueError): overthrust(4,9)

    def test_slide(self):
        self.assertEqual(slide(9),2)
        with self.assertRaises(ValueError): slide(0)

    def test_rounding(self):
        for speed in range(40):
            c,d=turn(speed,F(2,3),F(1,2))
            self.assertEqual(c,max(1,(2*speed+2)//3))
            self.assertEqual(d,(speed+1)//2)

if __name__=='__main__': unittest.main()

class AdvancedMovementTests(unittest.TestCase):
    def test_shortened_and_snap(self):
        self.assertEqual(shortened_turn(8,F(1,2),F(1,2),3),(7,1))
        self.assertEqual(shortened_turn(17,F(1,3),F(1,2),0,facings=2,agile=True),(12,9))
        self.assertEqual(split_turn(5),(2,3))
        with self.assertRaises(ValueError): shortened_turn(8,F(1,2),F(1,2),4)
        with self.assertRaises(ValueError): shortened_turn(8,F(1,2),F(1,2),0,facings=2)

    def test_extended_and_pivot(self):
        self.assertEqual(extended_turn_payment(8,2),6)
        with self.assertRaises(ValueError): extended_turn_payment(8,1)
        self.assertEqual(agile_pivot(2,3),6)
