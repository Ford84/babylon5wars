"""Distribution summaries for abstract, discrete research outcomes."""
import sys
from pathlib import Path
from fractions import Fraction

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "r2-foundations"))
from probability import distribution, rational, expectation, variance


def numeric_distribution(masses):
    result = {}
    for value, mass in distribution(masses).items():
        value = rational(value)
        result[value] = result.get(value, Fraction()) + mass
    return distribution(result)


def quantile(masses, level):
    """Left quantile, with level zero defined as the minimum support value."""
    level = rational(level)
    if not 0 <= level <= 1:
        raise ValueError("Quantile level must be in [0, 1]")
    masses = numeric_distribution(masses)
    cumulative = Fraction()
    for value, mass in sorted(masses.items()):
        cumulative += mass
        if cumulative >= level:
            return value
    raise AssertionError("Validated distribution failed to reach one")


def summary(masses, threshold):
    masses = numeric_distribution(masses)
    threshold = rational(threshold)
    return {
        "mean": expectation(masses, lambda x: x),
        "variance": variance(masses, lambda x: x),
        "at_or_above": sum((p for x, p in masses.items() if x >= threshold), Fraction()),
        "median": quantile(masses, "1/2"),
        "minimum": min(masses),
        "maximum": max(masses),
    }


def dominates(left, right):
    """Weak first-order dominance for outcomes where larger is preferred."""
    left, right = numeric_distribution(left), numeric_distribution(right)
    return all(
        sum((p for x, p in left.items() if x >= t), Fraction())
        >= sum((p for x, p in right.items() if x >= t), Fraction())
        for t in set(left) | set(right)
    )


def covariance(joint):
    """Covariance from a supplied joint distribution; no independence assumed."""
    joint = distribution(joint)
    for pair in joint:
        if not isinstance(pair, tuple) or len(pair) != 2:
            raise ValueError("Joint outcomes must be pairs")
        rational(pair[0])
        rational(pair[1])
    a = expectation(joint, lambda xy: xy[0])
    b = expectation(joint, lambda xy: xy[1])
    return expectation(joint, lambda xy: (rational(xy[0]) - a) * (rational(xy[1]) - b))
