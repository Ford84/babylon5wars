"""Tabletop critical probability and persistent resource state, pp61–65."""
from collections import Counter
from fractions import Fraction

def eligible(boxes_marked_this_turn, *, destroyed=False, structure=False, overthrust=False):
    if type(boxes_marked_this_turn) is not int or boxes_marked_this_turn<0:
        raise ValueError("Invalid damage")
    normal=int(boxes_marked_this_turn>0 and not destroyed and not structure)
    return normal+int(overthrust and not destroyed)

def distribution(damage, table):
    if type(damage) is not int or damage<0:
        raise ValueError("Invalid marked damage")
    if table not in ('sensor','reactor'):
        raise ValueError("Unknown table")
    counts=Counter()
    for roll in range(1,21):
        x=roll+damage
        if table=='sensor':
            effect=0 if x<=14 else 1 if x<=18 else 2 if x<=22 else 3 if x<=26 else 4
        else:
            effect=0 if x<=10 else 2 if x<=14 else 4 if x<=18 else 8 if x<=26 else 10
        counts[effect]+=1
    return {k:Fraction(v,20) for k,v in sorted(counts.items())}

def expected_loss(damage,table):
    return sum(k*p for k,p in distribution(damage,table).items())

def detonation_chance(destroyed_boxes, *, running):
    if type(destroyed_boxes) is not int or not 0<=destroyed_boxes<=100:
        raise ValueError("Percentage outside supported range")
    return Fraction(destroyed_boxes,100) if running else Fraction(0)

def surviving_output(ratings, destroyed):
    """Independent surviving outputs for pooled systems, no special exceptions."""
    if len(ratings)!=len(destroyed) or any(type(r) is not int for r in ratings):
        raise ValueError("Invalid array state")
    return sum(r for r,dead in zip(ratings,destroyed) if not dead)
