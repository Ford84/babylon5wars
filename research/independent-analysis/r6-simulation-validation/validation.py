"""Exact uncertainty coverage and preregistered held-out abstract resource cases."""
from fractions import Fraction as F
from math import sqrt, log, lgamma, exp
from pathlib import Path
import sys
sys.path.append(str(Path(__file__).resolve().parent.parent/'r6-simulation-validation'))
from experiment import exact, experiment

def binomial_coverage(n,p,alpha=F(1,20)):
    p,alpha=F(p),F(alpha)
    if type(n) is not int or n<1 or not 0<p<1 or not 0<alpha<1:
        raise ValueError("Coverage requires interior probability and positive sample")
    radius=sqrt(log(2/float(alpha))/(2*n))
    lo=max(0,int((float(p)-radius)*n)-2)
    hi=min(n,int((float(p)+radius)*n)+2)
    total=0.0
    for k in range(lo,hi+1):
        if abs(k/n-float(p))<=radius:
            total+=exp(lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1)+
                       k*log(float(p))+(n-k)*log1p(-float(p)))
    return total

def log1p(x):
    from math import log1p as f
    return f(x)

def heldout_plan():
    # Frozen before evaluation. These parameter combinations were not in R6's first four cases.
    combos=[
      (1,1,F(0),F(1,10)),(2,2,F(0),F(1,2)),(3,4,F(1,10),F(1,5)),
      (4,3,F(1,4),F(1,10)),(5,2,F(1,20),F(1,2)),(2,6,F(1,5),F(1,8)),
      (6,1,F(0),F(1,4)),(3,7,F(1,5),F(1,3)),(4,5,F(1,10),F(1,4)),
      (5,4,F(1,4),F(1,5)),(2,3,F(1,2),F(1,10)),(8,2,F(1,20),F(1,2))]
    return [dict(n=n,turns=t,common=c,local=p,seed=6101+i)
            for i,(n,t,c,p) in enumerate(combos)]

def run():
    rows=[]
    for x in heldout_plan():
        p=exact(x['n'],x['turns'],x['common'],x['local'])
        sim=experiment(x['n'],x['turns'],x['common'],x['local'],samples=20000,
                       seed=x['seed'],alpha=F(1,20))
        rows.append(dict(**{k:str(v) for k,v in x.items()},
                         exact=str(p),estimate=sim['estimate'],lower=sim['lower'],
                         upper=sim['upper'],interval_covers=sim['covered']))
    coverage=[]
    for p in (F(1,10),F(1,4),F(1,2),F(3,4),F(9,10)):
        for n in (100,500,2000):
            v=binomial_coverage(n,p)
            coverage.append(dict(p=str(p),n=n,nominal='0.95',exact_coverage=v,
                                 meets_bound=v>=0.95-1e-12))
    return dict(plan='frozen held-out abstract availability grid',alpha='1/20',
                samples_each=20000,heldout=rows,coverage=coverage)

if __name__=='__main__':
    import json
    print(json.dumps(run(),indent=2))
