"""Controlled per-declaration printed-roll study, with explicit assumptions."""
from fractions import Fraction
from targeting_reference import threshold, ordinary_hit_probability
from four_faction import distribution
from metrics import summary


def scenario(distance):
    cards = {
        "primus_battle_laser": {"fire_control": 4, "interval": 4, "bonus": 12},
        "omega_heavy_laser": {"fire_control": 3, "interval": 3, "bonus": 20},
        "sharlin_neutron_laser": {"fire_control": 4, "interval": 4, "bonus": 15},
        "gquan_heavy_laser": {"fire_control": 3, "interval": 3, "bonus": 20},
    }
    result = {}
    for name, card in cards.items():
        t = threshold(15, 1, 0, card["fire_control"], distance,
                      card["interval"], True)
        hit = ordinary_hit_probability(t)
        mean_roll = summary(distribution(4, card["bonus"]), 10)["mean"]
        result[name] = {"threshold": t, "p_hit": hit,
                        "mean_unmitigated": hit * mean_roll}
    return result


if __name__ == "__main__":
    for distance in (1, 5, 9):
        print("range", distance)
        for name, data in scenario(distance).items():
            print(name, {k: str(v) for k, v in data.items()})
