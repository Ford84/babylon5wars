"""Exact two-unit initiative reference for Second Edition, Compendium PDF p13.

Bonuses are scenario inputs, not catalogue statistics. Higher total moves later.
Equal totals use the higher bonus, then a symmetric independent roll-off.
"""
from fractions import Fraction
from collections import defaultdict
from probability import distribution


def initiative_order(bonus_a, bonus_b):
    if type(bonus_a) is not int or type(bonus_b) is not int:
        raise TypeError("Initiative bonuses must be integers")
    result = defaultdict(Fraction)
    for a in range(1, 21):
        for b in range(1, 21):
            ta, tb = a + bonus_a, b + bonus_b
            if ta == tb and bonus_a == bonus_b:
                result["A moves last"] += Fraction(1, 800)
                result["B moves last"] += Fraction(1, 800)
            elif (ta, bonus_a) > (tb, bonus_b):
                result["A moves last"] += Fraction(1, 400)
            else:
                result["B moves last"] += Fraction(1, 400)
    return distribution(result)
