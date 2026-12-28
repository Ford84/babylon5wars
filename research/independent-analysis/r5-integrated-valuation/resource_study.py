"""Bounded tabletop movement and power resource comparisons."""
from fractions import Fraction as F
from math import ceil
from pathlib import Path
import json

IDS=('earth-omega-v3-2e-sf','centauri-primus-v3-2e-sf',
     'centauri-vorchan-v3-2e-sf','minbari-sharlin-v3-2e-sf','narn-gquan-v3-2e-sf')

def load(records):
    lookup={r['id']:r for r in records}
    out={}
    from math import gcd
    for id in IDS:
        r=lookup[id]
        # Ratios for the two chart-only records were adjudicated in R4.
        ratios={'centauri-primus-v3-2e-sf':((2,3),(2,3)),
                'centauri-vorchan-v3-2e-sf':((1,2),(1,3))}
        def get_ratio(key,idx):
            v=r.get(key)
            return F(v['numerator'],v['denominator']) if v else F(*ratios[id][idx])
        out[id]=dict(turn=get_ratio('turnCostRatio',0),delay=get_ratio('turnDelayRatio',1),
            accel=r['accelerationCost'],eff=r['engineEfficiency']['power'],
            thrust_unit=r['engineEfficiency']['thrust'],surplus=r['extraPower'])
        if out[id]['thrust_unit']!=1: raise ValueError('Unsupported efficiency ratio')
    return out

def evaluate(row, *, speed, speed_change, free_thrust, reactor_loss=0, other_power=0):
    if any(type(x) is not int or x<0 for x in (speed,speed_change,free_thrust,reactor_loss,other_power)):
        raise ValueError('Nonnegative integer scenario inputs required')
    turn=max(1,ceil(speed*row['turn']))
    delay=ceil(speed*row['delay'])
    demand=turn+speed_change*row['accel']
    extra=max(0,demand-free_thrust)*row['eff']
    balance=row['surplus']-reactor_loss-other_power-extra
    return dict(turn_thrust=turn,turn_delay=delay,thrust_demand=demand,
                extra_power_needed=extra,balance=balance,feasible=balance>=0)

def run(records):
    hulls=load(records)
    return {id:{case:evaluate(row,**args) for case,args in {
        'steady_turn':dict(speed=9,speed_change=0,free_thrust=6),
        'accelerate_turn':dict(speed=9,speed_change=1,free_thrust=6),
        'loss_and_competition':dict(speed=9,speed_change=1,free_thrust=6,reactor_loss=2,other_power=2)
    }.items()} for id,row in hulls.items()}

if __name__=='__main__':
    import sys
    print(json.dumps(run(json.loads(Path(sys.argv[1]).read_text())),indent=2))
