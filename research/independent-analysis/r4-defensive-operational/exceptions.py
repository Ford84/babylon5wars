"""Abstract tabletop exception permissions. Flags require sheet evidence."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Traits:
    gravitic: bool = False
    agile: bool = False
    fighter: bool = False
    shuttle: bool = False

def permitted(action, traits=Traits(), *, rolling=False, pivoting=False):
    if action not in ('turn','pivot','roll','slide','speed','launch','land','snap'):
        raise ValueError("Unknown action")
    if (rolling or pivoting) and action in ('launch','land'):
        return False
    if action=='snap' and not (traits.agile or traits.fighter):
        return False
    if rolling and not traits.gravitic:
        return action=='speed'
    if pivoting and not traits.gravitic:
        return action in ('roll','pivot','slide') or (action=='turn' and traits.agile)
    return True

def terrain_value(kind, value, *, first_one=False):
    """Abstract terrain modifiers only for the explicitly listed categories."""
    if value<0 or kind not in ('atmosphere','gravity','asteroid_speed','dust_damage'):
        raise ValueError("Unsupported terrain value")
    if not first_one: return value
    if kind in ('atmosphere','gravity'): return max(0,value-1)
    if kind=='asteroid_speed': return max(0,value-2)
    return value*3//4

def adaptive_available(capacity, qualifying_counts):
    if type(capacity) is not int or capacity<0 or any(type(n) is not int or n<0 for n in qualifying_counts):
        raise ValueError("Invalid capacity")
    return min(capacity,sum(qualifying_counts))
