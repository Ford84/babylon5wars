"""Exact printed dice-roll references from four reviewed sheets."""
from collections import Counter
from fractions import Fraction
from itertools import product
from metrics import summary


def distribution(dice, bonus):
    if type(dice) is not int or not 1 <= dice <= 4 or type(bonus) is not int:
        raise ValueError("Unsupported dice")
    counts = Counter(sum(roll) + bonus for roll in product(range(1, 11), repeat=dice))
    return {outcome: Fraction(count, 10 ** dice) for outcome, count in counts.items()}


def references():
    entries = {
        "centauri_twin_array": (1, 4), "earth_particle_beam": (1, 6),
        "minbari_fusion_cannon": (1, 9), "narn_twin_array": (1, 4),
        "centauri_battle_laser": (4, 12), "earth_heavy_laser": (4, 20),
        "minbari_neutron_laser": (4, 15), "narn_heavy_laser": (4, 20)
    }
    return {key: summary(distribution(*values), 10) for key, values in entries.items()}


if __name__ == "__main__":
    for key, values in references().items():
        print(key, {name: str(value) for name, value in values.items()})
