import json
import math
from pathlib import Path
import unittest
from fractions import Fraction as F
from functools import lru_cache

import engagement as study
import effects as fx
from scenario import resolve_inputs
from source_gate import audit, bears, snap, CARDS
from targeting_reference import threshold
from raking_reference import volleys

HERE=Path(__file__).parent


@lru_cache(None)
def oracle(card, distance, web):
    """Second moments by closed form for dice and direct raw pulse enumeration."""
    fc, rate, step, _, _, _, damage=CARDS[card]
    t=16+fc[0]+rate*math.ceil(distance/step)-web
    if 'pulse-cannon' in card:
        unit=int(damage.split()[0])
        values=[unit*min(6,n+(t-k)//4) if k<=t else 0
                for k in range(1,21) for n in range(1,6)]
        m=F(sum(values),100)
        return m,F(sum(x*x for x in values),100)-m*m
    n,bonus=map(int,damage.split('d10+'))
    on_hit=n*F(11,2)+bonus
    p=F(max(0,min(t,20)),20)
    return p*on_hit,p*n*F(33,4)+p*(1-p)*on_hit**2


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=audit()
        cls.report=study.run()

    def test_snapshot(self):
        self.assertEqual(self.data,json.loads((HERE/'source-results.json').read_text()))
        self.assertEqual(self.data['screened'],2771)
        self.assertEqual(len(self.data['outside_tolerance']),13)
        sheets=self.data['studies'].values()
        self.assertEqual(sum(len(x['mounts']) for x in sheets),76)
        self.assertEqual(sum(len(x['cards']) for x in sheets),15)
        self.assertEqual({c for s in sheets for c in s['cards']},set(CARDS))
        self.assertEqual(json.loads(json.dumps(self.report,default=str)),
                         json.loads((HERE/'comparisons.json').read_text()))

    def test_release_stays_scoped(self):
        registry=self.report['registry']
        spec=self.report['scenario']
        self.assertEqual(len(resolve_inputs(spec,registry)),5)
        for key,value in [('objective','CP'),('population','flight'),('rules_revision','other')]:
            with self.assertRaises(ValueError):
                resolve_inputs(dict(spec,**{key:value}),registry)
        for change in [dict(decision='hold'),dict(open_issues=['conflict'])]:
            with self.assertRaises(ValueError):
                resolve_inputs(spec,dict(registry,omega=dict(registry['omega'],**change)))

    def test_directed_boundaries(self):
        for sheet in self.data['studies'].values():
            for _,_,_,_,_,start,width in sheet['mounts']:
                for delta,expected in [(0,True),(width,True),(-1,False),(width+1,False)]:
                    self.assertEqual(bears((start,width),(start+delta)%360),expected)
        with self.assertRaises(ValueError): bears((0,60),None)
        with self.assertRaises(ValueError): snap(11,60)

    def test_every_hex(self):
        positions=set()
        self.assertEqual(len(self.report['panels']),630)
        for row in self.report['panels']:
            d,case,name=row['range'],row['case'],row['sheet']
            side=row['probe']//60
            sheet=self.data['studies'][name]
            for j in row['side_offsets']:
                self.assertTrue(0<=j<d)
                # Position (d-j) steps along first ray and j along the next.
                b=60*side+math.degrees(math.atan2(math.sqrt(3)*j,2*d-j))
                positions.add((name,case,d,side,j))
                shots=0
                mean=var=F()
                for _,_,card,_,_,start,width in sheet['mounts']:
                    if (b-start)%360>width: continue
                    if card in ('energy-mine','plasma-accelerator','interceptor-mk-ii','electro-pulse-gun'):
                        continue
                    cycle=CARDS[card][4]
                    count=1+(10 if case=='shutdown' else 11)//cycle
                    if card=='twin-array': count*=2
                    m,v=oracle(card,d,4 if case=='web' else 0)
                    shots+=count
                    mean+=count*m
                    var+=count*v
                self.assertEqual((shots,mean,var),(row['available_shots'],row['mean'],row['variance']))
        self.assertEqual(positions,{(n,c,d,i,j) for n in self.data['studies']
                         for c in ('base','web','shutdown') for d in (1,5,9)
                         for i in range(6) for j in range(d)})

    def test_range_and_interaction(self):
        self.assertEqual(study.moments('twin-array',5)[0],F(19,4))
        self.assertEqual(study.moments('light-pulse-cannon',9,4),(0,0))
        self.assertEqual(threshold(15,1,0,4,5,1,False,penalty_per_step=-2),0)
        self.assertEqual(list(self.report['pulse_against_defence'].values()),
                         [F(1119,20),F(951,20),F(87,2),F(87,2)])
        self.assertEqual(study.moments('heavy-laser-cannon',5)[0]*3,F(1071,10))
        self.assertEqual(study.moments('battle-laser',5)[0]*4,F(612,5))


class Rules(unittest.TestCase):
    def test_power_cycle(self):
        self.assertEqual(fx.schedule(12,4,opportunities=range(5,13)),[5,9])
        self.assertEqual(fx.schedule(12,4,opportunities=range(5,13),off=(6,)),[5,10])
        self.assertEqual(fx.schedule(5,1,off=(2,3)),[1,4,5])
        self.assertEqual(fx.schedule(9,3,initial_ready=False),[3,6,9])
        self.assertEqual(fx.accelerator(11,[1,3,7,11],off=[9]),{1:1,3:2,7:3,11:2})
        with self.assertRaises(ValueError): fx.accelerator(3,[3],off=[3])

    def test_standard_rake_linked_flash(self):
        hits=list(zip('pap',volleys(25)))
        self.assertEqual(fx.armour_hits(hits,{'p':5,'a':3},continuous=True),17)
        self.assertEqual(fx.armour_hits(hits,{'p':5,'a':3}),12)
        self.assertEqual(fx.armour_hits([('p',7)]*2,{'p':5}),4)
        self.assertEqual(fx.flash(40,[(3,8),(2,4),(3,8),(5,20)]),([8,4,8,7],0))

    def test_piercing(self):
        self.assertEqual(fx.piercing(35,3,[0,2],oew=4),(12,11,12))
        self.assertEqual(fx.piercing(35,2,[1],oew=4),(17,18))
        self.assertEqual(threshold(15,4,0,4,5,4,False,-4),15)
        for extra,oew,listed in [([1,1],4,True),([0,1],3,True),([0,1],4,False)]:
            with self.assertRaises(ValueError): fx.piercing(35,3,extra,oew=oew,listed=listed)

    def test_sustained(self):
        args=dict(double_power=True,same_target=True,end_arc=True,los=True,tracked=True)
        self.assertEqual(fx.sustained(True,**args),'automatic')
        self.assertEqual(fx.sustained(False,**args),'reroll')
        for k in args:
            self.assertEqual(fx.sustained(True,**dict(args,**{k:False})),'cooldown')
        self.assertEqual(fx.sustained(True,**dict(args,tracked=False,promptly_restored=True)),'automatic')
        self.assertEqual(fx.sustained_cycle(4,3,['automatic','automatic'],limit=3),([4,5,6],7,10))
        self.assertEqual(fx.sustained_cycle(4,3,['cooldown']),([4],5,8))

    def test_intercept(self):
        for kind,value in [('conventional',6),('ballistic',9),('laser',0),('proximity',0)]:
            self.assertEqual(fx.intercept([-3]*3,kind),value)
        self.assertEqual(fx.intercept([-4]*3,'grouped',group_size=6),6)
        self.assertEqual(fx.intercept([-4]*3,'grouped',group_size=1),9)
        self.assertEqual(fx.intercept([-2]*6,'conventional',flight_defence=True),12)
        self.assertEqual(fx.intercept([-2]*2,'conventional'),3)

    def test_web_and_guardian(self):
        self.assertEqual(fx.web(['defensive','offensive']),(4,1))
        self.assertEqual(fx.web(['offensive']),(4,0))
        self.assertEqual(fx.web(['switch','off']),(0,0))
        self.assertEqual(fx.web(['defensive'],earth=False),(0,1))
        with self.assertRaises(ValueError): fx.web(['switch'],heavy=True)
        def legal(sector='f',dist=2,b=0,mode=True):
            return fx.guardian(sector,'f',dist,4,(300,120),b,ready=True,defensive=mode)
        self.assertTrue(legal())
        self.assertFalse(any([legal('p'),legal(dist=4),legal(b=90),legal(mode=False)]))
        with self.assertRaises(ValueError): legal(dist=0)

    def test_flight(self):
        self.assertEqual(fx.flight_pool([2]*6,[8,2,2],all_defensive=True),1)
        args=dict(escort=True,same_hex=True,faces_launch=True,ballistic=True,all_defensive=True)
        self.assertEqual(fx.flight_pool([2]*6,[4]*3,offence=5,**args),2)
        self.assertEqual(fx.flight_pool([2]*6,[5,7],offence=2,**args),1)
        for k in args:
            with self.assertRaises(ValueError):
                fx.flight_pool([2]*6,[5,7],**dict(args,**{k:False}))

    def test_missile(self):
        self.assertEqual(fx.missile(16,0,3,defensive_fire=[-2]*4,impact_los=True,in_arc=False),14)
        self.assertEqual(fx.missile(16,0,3,defensive_fire=[-2]*4,impact_los=False),11)
        self.assertEqual(fx.missile(16,0,3,defensive_fire=[-2]*4,impact_los=True,present=False),11)
        self.assertEqual(fx.missile(16,0,3,defensive_fire=[-2]*4,impact_los=True,fighter=True,other_fire=True),11)
        self.assertEqual(fx.missile(16,0,3,defensive_fire=[-2]*4,impact_los=True,fighter=True,other_fire=True,navigator=True),14)

    def test_mines(self):
        for d in (1,3,50):
            law=fx.mine(d)
            self.assertEqual(sum(law.values()),1)
            self.assertEqual(law[None],F(1,10))
            self.assertEqual(law[0,0],F(3,4))
            self.assertEqual(max(k[1] for k in law if k),min(d,5))
            self.assertEqual(sum(v*fx.mine_damage(k[1]) for k,v in law.items() if k),
                             24 if d==1 else F(114,5))
        self.assertEqual([fx.mine_damage(i,True) for i in range(3)],[15,5,0])
        for d in (0,51):
            with self.assertRaises(ValueError): fx.mine(d)

    def test_special(self):
        self.assertEqual([fx.dropout('fighter',i) for i in range(4)],[1,F(2,3),F(1,3),0])
        self.assertEqual(fx.dropout('shuttle',0),1)
        self.assertEqual(fx.dropout('super-heavy',0),0)
        self.assertEqual([fx.plasma(i,5,5,full_bonus=12) for i in (1,2,3,4)],[F(14,5),12,27,27])
        self.assertEqual(fx.plasma(3,5,5,full_bonus=5),20)

    def test_control_brackets(self):
        self.assertEqual([fx.fire_control('heavy-laser-cannon',c) for c in
                          ['capital','heavy','base','medium','light','shuttle','fighter']],
                         [3,3,3,2,2,-4,-4])
        self.assertEqual(fx.fire_control('interceptor-mk-ii','fighter'),8)
        with self.assertRaises(ValueError): fx.fire_control('interceptor-mk-ii','capital')
        with self.assertRaises(ValueError): fx.fire_control('energy-mine','heavy')

    def test_flash_collateral(self):
        self.assertEqual(fx.collateral(40),10)
        self.assertEqual(fx.collateral(30),8)
        self.assertEqual(fx.collateral(30,energy_mine=True),0)

    def test_laws(self):
        for card in ('heavy-laser-cannon','battle-laser','neutron-laser','fusion-cannon',
                     'standard-particle-beam','twin-array','heavy-pulse-cannon','light-pulse-cannon'):
            for distance in (1,5,9):
                for web in (0,4):
                    mass=study.shot_law(card,distance,web)
                    self.assertEqual(sum(mass.values()),1)
                    self.assertGreaterEqual(min(mass.values()),0)
                    self.assertEqual(study.moments(card,distance,web),oracle(card,distance,web))
