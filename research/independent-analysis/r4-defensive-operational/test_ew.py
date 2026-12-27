import unittest
from ew import extra_cost, output, pool, allocate

class EWTests(unittest.TestCase):
    def test_published_cost(self):
        self.assertEqual(extra_cost(8,1),9)
        self.assertEqual(extra_cost(8,2),19)
        self.assertEqual(output(8,6,1),(7,9))
        self.assertEqual(output(8,0,1),(1,9))
        self.assertEqual(output(8,-1,1),(0,9))
        self.assertEqual(output(8,-1,2),(1,19))

    def test_power_and_arrays(self):
        self.assertEqual(output(8,6,powered=False),(0,0))
        a=[dict(original=8,current=8,purchased=1),dict(original=4,current=4)]
        self.assertEqual(pool(a,base_power=10),(13,1))
        with self.assertRaises(ValueError): pool(a,base_power=8)
        b=[dict(original=8,current=6),dict(original=4,current=4,purchased=1)]
        with self.assertRaises(ValueError): pool(b,base_power=10)
        self.assertEqual(pool(b,base_power=10,base=True),(11,5))
        with self.assertRaises(ValueError): output(8,6,1,powered=False)

    def test_allocation(self):
        self.assertEqual(allocate(8,3,[2,3]),0)
        self.assertEqual(allocate(8,3,[2]),3)
        with self.assertRaises(ValueError): allocate(8,4,[5])
        with self.assertRaises(ValueError): allocate(8,-1,[])

    def test_cost_identity(self):
        for original in range(13):
            for count in range(8):
                self.assertEqual(extra_cost(original,count),
                                 sum(range(original+1,original+count+1)))

if __name__=='__main__':
    unittest.main()
