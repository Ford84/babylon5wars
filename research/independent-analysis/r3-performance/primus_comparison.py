"""Printed damage-roll distributions, excluding targeting and mitigation."""
from collections import Counter
from fractions import Fraction
from itertools import product
from metrics import summary


def damage(dice, bonus):
    if type(dice) is not int or dice < 1 or type(bonus) is not int:
        raise ValueError("Invalid dice specification")
    counts = Counter(sum(roll) + bonus for roll in product(range(1, 11), repeat=dice))
    return {value: Fraction(count, 10 ** dice) for value, count in counts.items()}


def compare():
    return {
        "twin_array": summary(damage(1, 4), 10),
        "battle_laser": summary(damage(4, 12), 34),
    }


if __name__ == "__main__":
    for name, result in compare().items():
        print(name, {key: str(value) for key, value in result.items()})
