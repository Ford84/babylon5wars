import unittest
from exceptions import Traits, permitted, terrain_value, adaptive_available

class ExceptionTests(unittest.TestCase):
    def test_gravitic(self):
        self.assertFalse(permitted('turn',rolling=True))
        g=Traits(gravitic=True)
        self.assertTrue(permitted('turn',g,rolling=True))
        self.assertTrue(permitted('speed',g,pivoting=True))
        self.assertFalse(permitted('launch',g,rolling=True))
        self.assertFalse(permitted('land',g,pivoting=True))

    def test_agile(self):
        self.assertFalse(permitted('snap'))
        self.assertTrue(permitted('snap',Traits(agile=True)))
        self.assertTrue(permitted('snap',Traits(fighter=True)))
        self.assertFalse(permitted('snap',Traits(shuttle=True)))
        self.assertTrue(permitted('turn',Traits(agile=True),pivoting=True))

    def test_terrain(self):
        self.assertEqual(terrain_value('atmosphere',2,first_one=True),1)
        self.assertEqual(terrain_value('gravity',0,first_one=True),0)
        self.assertEqual(terrain_value('asteroid_speed',5,first_one=True),3)
        self.assertEqual(terrain_value('dust_damage',5.5,first_one=True),4)
        self.assertEqual(terrain_value('dust_damage',5.5),5.5)

    def test_adaptation(self):
        self.assertEqual(adaptive_available(5,[1,2]),3)
        self.assertEqual(adaptive_available(5,[4,4]),5)
        self.assertEqual(adaptive_available(5,[]),0)
        with self.assertRaises(ValueError): adaptive_available(5,[-1])

if __name__=='__main__': unittest.main()
