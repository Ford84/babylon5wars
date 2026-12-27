"""Restricted ordinary starship targeting reference, Compendium PDF pp37-38."""
from fractions import Fraction


def threshold(defence, offensive_ew, defensive_ew, fire_control,
              distance, interval, lock_on, other_modifier=0, *, penalty_per_step=-1):
    inputs = (defence, offensive_ew, defensive_ew, fire_control,
              distance, interval, other_modifier, penalty_per_step)
    if any(type(x) is not int for x in inputs) or type(lock_on) is not bool:
        raise TypeError("Integer inputs and a boolean lock-on are required")
    if min(offensive_ew, defensive_ew, distance) < 0 or interval < 1 or penalty_per_step >= 0:
        raise ValueError("Invalid allocation, distance or interval")
    penalty = -penalty_per_step * ((distance + interval - 1) // interval)
    if not lock_on:
        penalty *= 2
    return defence + offensive_ew - defensive_ew + fire_control - penalty + other_modifier


def ordinary_hit_probability(target):
    """Enumerate only 1..20 thresholds. Extreme thresholds require separate review."""
    if type(target) is not int or not 1 <= target <= 20:
        raise ValueError("Threshold outside verified reference scope")
    return Fraction(sum(roll <= target for roll in range(1, 21)), 20)
