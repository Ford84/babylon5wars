"""Uncalibrated resource-state reference for integrated tabletop research."""
from fractions import Fraction as F

def probability(p):
    p=F(p)
    if not 0<=p<=1: raise ValueError("Invalid probability")
    return p

def available_capacity(systems, *, power):
    """Maximum usable abstract capacity under a shared integer budget."""
    if type(power) is not int or power<0: raise ValueError("Invalid budget")
    options={0:0}
    for cost,capacity in systems:
        if type(cost) is not int or type(capacity) is not int or min(cost,capacity)<0:
            raise ValueError("Invalid system")
        next_options=dict(options)
        for used,value in options.items():
            if used+cost<=power:
                next_options[used+cost]=max(next_options.get(used+cost,-1),value+capacity)
        options=next_options
    return max(options.values())

def expected_capacity(states):
    """Explicit joint state probabilities allow correlated losses."""
    states=list(states)
    if sum(probability(p) for p,_,_ in states)!=1:
        raise ValueError("State probabilities must sum to one")
    return sum((F(p)*available_capacity(systems,power=power)
                for p,systems,power in states),F(0))

def interaction(value, base, a, b):
    """Marginal interaction for disjoint sets of resources."""
    base,a,b=set(base),set(a),set(b)
    if base&a or base&b or a&b: raise ValueError("Overlapping additions")
    return value(base|a|b)-value(base|a)-value(base|b)+value(base)
