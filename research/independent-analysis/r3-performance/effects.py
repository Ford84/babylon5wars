"""Compendium research cases. Inputs describe the game state at the decision."""
from fractions import Fraction as F
from collections import Counter
from itertools import product
from source_gate import CARDS, bears


def schedule(turns, interval, *, off=(), opportunities=None, initial_ready=True):
    """One mount, fire at first available opportunity. No special cooldown."""
    if min(turns, interval) < 1:
        raise ValueError('Invalid horizon or interval')
    ready = 1 if initial_ready else interval
    fired = []
    for t in range(1, turns+1):
        if t in off:
            ready = t + interval
        elif t >= ready and (opportunities is None or t in opportunities):
            fired.append(t)
            ready = t + interval
    return fired


def intercept(ratings, incoming, *, group_size=1, flight_defence=False):
    """Positive magnitude. Eligible shots in the declared order against one attack."""
    if incoming in ('laser', 'proximity'):
        return 0
    if incoming not in ('conventional', 'ballistic', 'grouped') or group_size < 1:
        raise ValueError('Unknown attack')
    if any(type(r) is not int or r >= 0 for r in ratings):
        raise ValueError('Defensive rating required')
    grouped = int(incoming == 'grouped' and group_size > 1)
    return sum(max(0, -r-grouped-(0 if flight_defence or incoming=='ballistic' else j))
               for j,r in enumerate(ratings))


def web(modes, *, earth=True, heavy=False, reduction=4):
    """Supplied mounts already bear and survive. Return web and defensive shots."""
    if any(m not in ('defensive','offensive','off','switch') for m in modes):
        raise ValueError('Mode')
    if heavy and 'switch' in modes:
        raise ValueError('Resolve immediate heavy switch at power allocation')
    return (reduction if earth and any(m in ('defensive','offensive') for m in modes) else 0,
            modes.count('defensive'))


def guardian(guardian_sector, incoming_sector, to_attacker, target_range,
             arc, bearing, *, ready, defensive):
    """Distances and sectors after resolving same-hex movement history."""
    if min(to_attacker,target_range)<=0 or None in (guardian_sector,incoming_sector):
        raise ValueError('Resolve previous positions first')
    return (ready and defensive and guardian_sector==incoming_sector
            and to_attacker<target_range and bears(arc,bearing))


def flight_pool(guns, allocation, *, all_defensive, escort=False, same_hex=False,
                faces_launch=False, ballistic=False, offence=1):
    """Per-fighter usable rating magnitudes. Linked guns stay together."""
    if not all_defensive or (escort and not (same_hex and faces_launch and ballistic)):
        raise ValueError('Ineligible flight defence')
    if any(x<0 for x in allocation) or any(x<0 for x in guns) or sum(allocation)>sum(guns):
        raise ValueError('Invalid allocation')
    if not escort:
        states={tuple(allocation)}
        for power in guns:
            states |= {s[:j]+(x-power,)+s[j+1:] for s in states
                       for j,x in enumerate(s) if x>=power}
        if (0,)*len(allocation) not in states:
            raise ValueError('Split linked guns')
    return max(1,offence-3) if escort else offence


def piercing(total, sections, extras, *, oew, listed=True):
    """Capital/base and heavy combat vessel cases with target-assigned remainder."""
    if not listed or oew<4 or sections not in (2,3) or total<0:
        raise ValueError('Piercing unavailable')
    q,r=divmod(total, sections)
    if len(set(extras))!=r or len(extras)!=r or not set(extras)<=set(range(sections)):
        raise ValueError('Assign remainder to separate sections')
    return tuple(q+int(i in extras) for i in range(sections))


def sustained(first_hit, *, double_power, same_target, end_arc, los, tracked,
              promptly_restored=False):
    """Second turn of ordinary sustained fire. Tracking is adjudicated from history."""
    if not all((double_power,same_target,end_arc,los,tracked or promptly_restored)):
        return 'cooldown'
    return 'automatic' if first_hit else 'reroll'


def armour_hits(volleys, armour, *, continuous=False):
    """Fixed surviving locations. Carry paid armour across one rake or continuation."""
    paid=set()
    hits=0
    for key,amount in volleys:
        hits+=max(0,amount-(0 if continuous and key in paid else armour[key]))
        paid.add(key)
    return hits


def flash(total, locations):
    """Legal successive fresh locations in order. Return marked hits and excess."""
    hits=[]
    for armour,boxes in locations:
        if not total: break
        after=max(0,total-armour)
        hits.append(min(boxes,after))
        total=max(0,after-boxes)
    return hits,total


def mine(distance):
    """Map direction 1..6 and displacement, (0,0) direct, None fizzle."""
    if not 1<=distance<=50: raise ValueError('Illegal launch')
    outcomes=Counter()
    for attack,direction,scatter in product(range(1,21),range(1,11),range(1,6)):
        key=(0,0) if attack<=15 else ((direction,min(distance,scatter)) if direction<=6 else None)
        outcomes[key]+=1
    return {k:F(v,1000) for k,v in outcomes.items()}


def mine_damage(offset, enormous=False):
    if offset<0: raise ValueError('Distance')
    return (30 if offset==0 else 10 if offset==1 else 0)//(2 if enormous else 1)


def dropout(kind,critical_count):
    """Chance of forced end-turn dropout given an EP hit, p87."""
    if type(critical_count) is not int or critical_count<0: raise ValueError('Critical count')
    if kind in ('super-heavy','ship'): return F(0)
    if kind not in ('fighter','shuttle'): raise ValueError('Target type')
    return F(max(0,6-2*critical_count),6)


def plasma(charge, distance, armour, *, full_bonus):
    """Explicit alternative full-charge readings. Return mean after one armour layer."""
    if charge<1 or min(armour,distance)<0 or full_bonus not in (5,12):
        raise ValueError('Charge or scenario')
    dice,bonus=[(1,4),(2,8),(4,full_bonus)][min(charge,3)-1]
    return F(sum(max(0,sum(d)+bonus-distance-armour//2)
                 for d in product(range(1,11),repeat=dice)),10**dice)


def accelerator(turns, triggers, *, off=(), initial=0):
    """Powered turns of charge at firing. Begin immediately before turn one."""
    charge=initial
    shots={}
    for t in range(1,turns+1):
        if t in off:
            if t in triggers:
                raise ValueError('Unpowered shot')
            charge=0
            continue
        charge=min(3,charge+1)
        if t in triggers:
            shots[t]=charge
            charge=0
    return shots


def missile(defence, dew, control, *, impact_los, present=True, defensive_fire=(),
            fighter=False, in_arc=True, other_fire=False, navigator=False):
    """Ordinary missile after checking launch legality and distance, pp102–103."""
    bonus=impact_los and present and (not fighter or navigator or (in_arc and not other_fire))
    return defence-dew-intercept(defensive_fire,'ballistic')+3+(control if bonus else 0)


def sustained_cycle(start, interval, continuations, *, limit=2):
    """Turns actually fired, forced off turn, and earliest ordinary shot."""
    if start<1 or interval<1 or limit<2:
        raise ValueError('Timing')
    fired=[start]
    for state in continuations:
        if len(fired)==limit or state=='cooldown':
            break
        if state not in ('automatic','reroll'):
            raise ValueError('Unknown continuation')
        fired.append(fired[-1]+1)
    if len(fired)<limit and (not continuations or continuations[-1]!='cooldown'):
        raise ValueError('Incomplete history')
    cooldown=fired[-1]+1
    return fired,cooldown,cooldown+interval


def fire_control(card, target):
    """Ship-mounted card against the named class, Compendium p38."""
    classes=(('capital','heavy','base'),('medium','light'),('shuttle','fighter'))
    for i,group in enumerate(classes):
        if target in group:
            fc=CARDS[card][0][i]
            if fc is None:
                raise ValueError('No ordinary shot for this target')
            return fc
    raise ValueError('Target class')


def collateral(total, *, energy_mine=False):
    """Other units in hex. Energy mines apply their own area rule instead."""
    if total<0:
        raise ValueError('Damage')
    return 0 if energy_mine else (total+2)//4
