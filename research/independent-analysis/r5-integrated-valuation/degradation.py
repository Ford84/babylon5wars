"""Abstract persistent resource availability. No Combat Point calibration."""
from fractions import Fraction as F
from collections import defaultdict
from itertools import product
from valuation import probability, available_capacity

def transition(mask, count, common_loss, local_loss):
    """A shared failure removes all modules. Local failures are conditional on no shared failure."""
    c,p=probability(common_loss),probability(local_loss)
    if type(count) is not int or not 0<=count<=8 or not 0<=mask<2**count:
        raise ValueError("Invalid state")
    out=defaultdict(F)
    out[0]+=c
    active=[i for i in range(count) if mask>>i&1]
    for survives in product((False,True),repeat=len(active)):
        new=0
        mass=1-c
        for i,yes in zip(active,survives):
            mass*=1-p if yes else p
            if yes: new|=1<<i
        out[new]+=mass
    return {k:v for k,v in out.items() if v}

def study(modules, power, turns, common_loss, local_loss):
    """Capacity at start of each turn, followed by irreversible end-turn losses."""
    if type(turns) is not int or turns<1 or len(modules)>8:
        raise ValueError("Invalid horizon or module count")
    n=len(modules)
    states={2**n-1:F(1)}
    rows=[]
    for turn in range(1,turns+1):
        capacity=sum((p*available_capacity([m for i,m in enumerate(modules) if mask>>i&1],power=power)
                      for mask,p in states.items()),F())
        available=sum((p for mask,p in states.items() if mask),F())
        rows.append(dict(turn=turn,expected_capacity=capacity,any_available=available))
        next_states=defaultdict(F)
        for mask,p in states.items():
            for nxt,q in transition(mask,n,common_loss,local_loss).items():
                next_states[nxt]+=p*q
        states=dict(next_states)
    return rows

def report():
    from valuation import interaction
    modules=[(2,4),(2,4)]
    out={}
    for common in (F(0),F(1,10),F(1,4)):
        for local in (F(0),F(1,10),F(1,4)):
            for power in (2,4):
                rows=study(modules,power,4,common,local)
                out[f'common={common},local={local},power={power}']=rows
    return out



def matched_marginals(loss=F(1,5), turns=4):
    """Hold per-module one-turn loss fixed while varying common dependence."""
    q=probability(loss)
    rows=[]
    for c in sorted(set((F(0),q/2,q))):
        local=(q-c)/(1-c) if c<1 else F(0)
        result=study([(2,4),(2,4)],2,turns,c,local)
        rows.append(dict(common=c,local=local,rows=result))
    return rows

if __name__=='__main__':
    import json
    print(json.dumps(dict(grid=report(),matched=matched_marginals()),default=str,indent=2))
