import unittest
from defence import ordinary_volley, raking_protection

class DefenceTests(unittest.TestCase):
    def test_published_shield_example(self):
        self.assertEqual(ordinary_volley(12, 3, 5, 20, 0)['system'], 4)

    def test_published_overkill_example(self):
        self.assertEqual(ordinary_volley(15, 0, 3, 6, 4),
                         dict(system=6, structure=2, destination="section"))

    def test_absorption_and_primary(self):
        self.assertEqual(ordinary_volley(3, 4, 5, 8, 4)['system'], 0)
        self.assertEqual(ordinary_volley(15, 0, 3, 6, 4, structure_exists=False)['destination'], 'primary')

    def test_bounds(self):
        for args in ((-1,0,0,1,0), (1,None,0,1,0), (1,0,0,0,0)):
            with self.assertRaises(ValueError):
                ordinary_volley(*args)
        self.assertEqual(raking_protection(10, 3, 4), 3)

if __name__ == '__main__':
    unittest.main()
