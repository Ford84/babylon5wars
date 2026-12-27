"""Single pulse declaration under explicitly bounded ordinary assumptions."""
from collections import Counter
from fractions import Fraction


def distribution(target, grouping, maximum):
    if any(type(v) is not int for v in (target, grouping, maximum)):
        raise TypeError("Integers required")
    if not 1 <= target <= 20 or grouping < 1 or maximum < 1:
        raise ValueError("Outside validated bounds")
    outcomes = Counter()
    for hit_roll in range(1, 21):
        for volley_roll in range(1, 6):
            hits = 0 if hit_roll > target else min(maximum, volley_roll + (target - hit_roll) // grouping)
            outcomes[hits] += 1
    return {hits: Fraction(n, 100) for hits, n in outcomes.items()}


def expected_pulses(target, grouping, maximum):
    return sum((hits * p for hits, p in distribution(target, grouping, maximum).items()), Fraction())
