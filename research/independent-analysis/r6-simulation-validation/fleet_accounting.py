"""Conditional resource accounting for a tabletop fleet. No transferable power."""
from fractions import Fraction
from math import ceil
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent / "r5-integrated-valuation"))
from resource_study import load, evaluate, IDS

def independent_budget(row, speed, change, free, loss, other):
    # Independent arithmetic oracle for integer movement and power costs.
    def rounded(r):
        q=Fraction(speed)*r
        return -(-q.numerator//q.denominator)
    turn=max(1,rounded(row['turn']))
    demand=turn+change*row['accel']
    needed=max(0,demand-free)*row['eff']
    return row['surplus']-loss-other-needed

def fleet(hulls, members, *, speed, change, free, loss, other):
    if len(set(members))!=len(members):
        raise ValueError("Member instance IDs must be unique")
    rows=[]
    for instance,hull in members.items():
        r=evaluate(hulls[hull],speed=speed,speed_change=change,free_thrust=free,
                   reactor_loss=loss,other_power=other)
        oracle=independent_budget(hulls[hull],speed,change,free,loss,other)
        if r['balance']!=oracle: raise AssertionError("Budget disagreement")
        rows.append(dict(instance=instance,hull=hull,**r))
    return dict(members=rows,feasible_count=sum(r['feasible'] for r in rows),
                total_shortfall=sum(max(0,-r['balance']) for r in rows),
                unused_surplus=sum(max(0,r['balance']) for r in rows),
                all_feasible=all(r['feasible'] for r in rows))

def run(records):
    h=load(records)
    members={f'unit-{n}':id for n,id in enumerate(IDS,1)}
    cases={
      'reference':dict(speed=9,change=0,free=6,loss=0,other=0),
      'pressure':dict(speed=9,change=1,free=6,loss=2,other=2),
      'held-out-low':dict(speed=5,change=1,free=8,loss=1,other=0),
      'held-out-high':dict(speed=12,change=2,free=9,loss=3,other=1)}
    return {name:fleet(h,members,**params) for name,params in cases.items()}

if __name__=='__main__':
    import json,sys
    from pathlib import Path
    print(json.dumps(run(json.loads(Path(sys.argv[1]).read_text())),indent=2))
