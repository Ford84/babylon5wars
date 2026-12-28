"""Fixed-sample validation of abstract persistent resource availability."""
from fractions import Fraction as F
from random import Random
from math import sqrt, log
from itertools import product

def exact(n, turns, common, local):
    c,p=F(common),F(local)
    if type(n) is not int or n<1 or type(turns) is not int or turns<0 or not 0<=c<=1 or not 0<=p<=1:
        raise ValueError("Invalid scenario")
    return (1-c)**turns*(1-(1-(1-p)**turns)**n)

def trial(n, turns, common, local, rng):
    alive=n
    for _ in range(turns):
        if rng.random()<float(common): return 0
        alive=sum(rng.random()>=float(local) for _ in range(alive))
        if not alive: return 0
    return int(alive>0)

def experiment(n, turns, common, local, *, samples, seed, alpha=F(1,20)):
    truth=exact(n,turns,common,local)
    if type(samples) is not int or samples<1 or not 0<float(alpha)<1:
        raise ValueError("Invalid sampling plan")
    rng=Random(seed)
    hits=sum(trial(n,turns,common,local,rng) for _ in range(samples))
    estimate=hits/samples
    radius=sqrt(log(2/float(alpha))/(2*samples))
    return dict(n=n,turns=turns,common=str(common),local=str(local),samples=samples,
                seed=seed,alpha=str(alpha),successes=hits,estimate=estimate,
                exact=str(truth),lower=max(0,estimate-radius),upper=min(1,estimate+radius),
                covered=abs(estimate-float(truth))<=radius)

def run():
    # Frozen plan. The final two cases are held-out parameter combinations.
    cases=[('reference',2,3,F(0),F(1,5),6001),
           ('shared',2,3,F(1,10),F(1,9),6002),
           ('held-out',3,5,F(1,20),F(1,4),6003),
           ('held-out',4,2,F(1,5),F(1,8),6004)]
    return [dict(split=split,**experiment(n,t,c,p,samples=20000,seed=s))
            for split,n,t,c,p,s in cases]

if __name__=='__main__':
    import json
    print(json.dumps(run(),indent=2))
