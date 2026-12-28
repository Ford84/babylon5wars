import unittest
from power import *

class PowerTests(unittest.TestCase):
    def test_destroyed_not_recovered(self):
        systems={'a':(2,True),'b':(3,False)}
        self.assertEqual(budget(-2,0,systems),-2)
        self.assertEqual(budget(-2,0,systems,['b']),1)
        with self.assertRaises(ValueError): budget(-2,0,systems,['a'])

    def test_shortage(self):
        self.assertEqual(power_state(-10,recoverable=9),'shutdown')
        self.assertEqual(power_state(-10,recoverable=10),'allocation possible')
        self.assertEqual(allocate(5,[2,3]),0)
        with self.assertRaises(ValueError): allocate(5,[6])

    def test_reactor(self):
        self.assertEqual(reactor_loss_outcome(),'ship destroyed')
        self.assertEqual(reactor_loss_outcome(base=True),'section destroyed')
        self.assertEqual(reactor_loss_outcome(base=True,primary=True),'base destroyed')
        self.assertEqual(reactor_loss_outcome(exception='special rule'),'special rule')

    def test_conservation(self):
        for extra in range(-5,6):
            for loss in range(8):
                self.assertEqual(budget(extra,loss,{'a':(4,False)},['a']),extra-loss+4)
        with self.assertRaises(ValueError): budget(0,0,{},['missing'])

if __name__=='__main__': unittest.main()
