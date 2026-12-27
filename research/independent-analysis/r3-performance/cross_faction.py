"""Compare explicitly transcribed printed damage rolls."""
from collections import Counter
from fractions import Fraction
from itertools import product
from metrics import summary


def roll_distribution(dice, bonus):
    if type(dice) is not int or dice < 1 or type(bonus) is not int:
        raise ValueError("Invalid dice")
    counts = Counter(sum(roll) + bonus for roll in product(range(1, 11), repeat=dice))
    return {value: Fraction(count, 10 ** dice) for value, count in counts.items()}


def compare():
    profiles = {"centauri_twin_array": (1, 4), "earth_particle_beam": (1, 6),
                "centauri_battle_laser": (4, 12), "earth_heavy_laser": (4, 20)}
    return {name: summary(roll_distribution(*spec), 10) for name, spec in profiles.items()}


if __name__ == "__main__":
    for name, result in compare().items():
        print(name, {k: str(v) for k, v in result.items()})
