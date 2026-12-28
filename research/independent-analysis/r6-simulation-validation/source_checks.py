"""Published numerical examples and bounded platform resource checks."""
from fractions import Fraction as F
from math import ceil
from pathlib import Path
import sys
sys.path.append(str(Path(__file__).resolve().parent.parent/'r5-integrated-valuation'))
from resource_study import load, evaluate, IDS
sys.path.append(str(Path(__file__).resolve().parent.parent/'r4-defensive-operational'))
from movement import acceleration, turn, remaining_delay, thrust
from defence import ordinary_volley

def movement(speed,turn_rate,delay_rate,change,accel,free,eff):
    row=dict(turn=F(turn_rate),delay=F(delay_rate),accel=accel,eff=eff,surplus=0)
    return evaluate(row,speed=speed,speed_change=change,free_thrust=free)

def published():
    # Compendium PDF pages and independent printed expected numbers.
    return {
      'p23-acceleration': (acceleration(3,2),6),
      'p24-turn': (turn(6,F(2,3),F(1,2))[0],4),
      'p24-delay': (turn(9,F(1),F(1,2))[1],5),
      'p25-adjusted-delay': (remaining_delay(15,F(1,2),5),3),
      'p40-protection': (ordinary_volley(12,3,5,20,0)['system'],4),
      'p41-overkill': (ordinary_volley(15,0,3,6,4)['structure'],2),
      'p22-extra-thrust': (9//3,3),
      'p22-total-thrust': (thrust(12,9,3),15),
    }

def platform_checks(records):
    rows=load(records)
    checks={}
    for id in IDS:
        row=rows[id]
        result=evaluate(row,speed=9,speed_change=1,free_thrust=6,reactor_loss=2,other_power=2)
        # Independent rational calculation, including ceiling via integer division.
        q=9*row['turn']
        t=max(1,-(-q.numerator//q.denominator))
        d=9*row['delay']
        delay=-(-d.numerator//d.denominator)
        expected=row['surplus']-4-max(0,t+row['accel']-6)*row['eff']
        checks[id]=dict(balance=result['balance'],expected_balance=expected,
                        turn=result['turn_thrust'],delay=result['turn_delay'],
                        agrees=result['balance']==expected and result['turn_thrust']==t and result['turn_delay']==delay)
    return checks

if __name__=='__main__':
    import json
    result={'published':{k:dict(actual=a,expected=b,agrees=a==b) for k,(a,b) in published().items()}}
    if len(sys.argv)>1:
        result['platforms']=platform_checks(json.loads(Path(sys.argv[1]).read_text()))
    print(json.dumps(result,indent=2))
