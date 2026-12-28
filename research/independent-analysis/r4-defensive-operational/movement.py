"""Bounded tabletop movement accounting, Compendium pp21–27."""
from fractions import Fraction
from math import ceil

def cost(speed, rate, *, minimum=0):
    if type(speed) is not int or speed<0 or rate<0 or minimum<0:
        raise ValueError("Invalid speed or rate")
    return max(minimum,ceil(speed*Fraction(rate)))

def turn(speed, turn_rate, delay_rate):
    return cost(speed,turn_rate,minimum=1),cost(speed,delay_rate)

def acceleration(change, rate):
    if type(change) is not int or type(rate) is not int or rate<0:
        raise ValueError("Invalid acceleration")
    return abs(change)*rate

def thrust(free, power, efficiency, *, engine_online=True):
    if min(free,power)<0 or efficiency<1:
        raise ValueError("Invalid budget")
    if not engine_online:
        return 0
    return free+power//efficiency

def overthrust(rating, used):
    if type(rating) is not int or type(used) is not int or min(rating,used)<0 or used>2*rating:
        raise ValueError("Thruster capacity exceeded")
    return max(0,used-rating)

def remaining_delay(speed, rate, moved, *, satisfied=False):
    if type(moved) is not int or moved<0:
        raise ValueError("Invalid movement")
    return 0 if satisfied else max(0,cost(speed,rate)-moved)

def slide(speed):
    if speed<1:
        raise ValueError("No movement available")
    return cost(speed,Fraction(1,5))

def shortened_turn(speed, turn_rate, delay_rate, reduction, *, facings=1, agile=False):
    if type(reduction) is not int or reduction<0 or facings not in (1,2,3) or (facings>1 and not agile):
        raise ValueError("Invalid turn")
    base,delay=turn(speed,turn_rate,delay_rate)
    if reduction>max(0,delay-1):
        raise ValueError("Delay cannot be shortened further")
    return max(facings,base*facings)+reduction,delay-reduction

def split_turn(total):
    if type(total) is not int or total<1:
        raise ValueError("Invalid turn cost")
    return total//2,(total+1)//2

def extended_turn_payment(total,paid):
    if type(total) is not int or type(paid) is not int or total<1 or paid*4<total or paid>=total:
        raise ValueError("Invalid initial payment")
    return total-paid

def agile_pivot(cost_per_facing, facings):
    if type(cost_per_facing) is not int or cost_per_facing<0 or facings not in (1,2,3):
        raise ValueError("Invalid pivot")
    return cost_per_facing*facings
