"""Fixed-sample checks for abstract finite distributions."""
import math
import random
from fractions import Fraction
from metrics import numeric_distribution
from probability import rational


def sample(masses, count, seed):
    """Draw reproducibly from rational masses using integer tickets."""
    if type(count) is not int or count < 1 or type(seed) is not int:
        raise ValueError("A positive integer count and integer seed are required")
    masses = numeric_distribution(masses)
    denominator = math.lcm(*(p.denominator for p in masses.values()))
    cumulative = []
    running = 0
    for value, p in sorted(masses.items()):
        running += int(p * denominator)
        cumulative.append((running, value))
    rng = random.Random(seed)
    for _ in range(count):
        ticket = rng.randrange(denominator)
        for limit, value in cumulative:
            if ticket < limit:
                yield value
                break


def bounded_mean_interval(observations, lower, upper, alpha=0.05):
    """Two-sided Hoeffding interval for independent bounded observations.

    The caller must establish independence and a fixed sample size in advance.
    """
    lower, upper = rational(lower), rational(upper)
    if lower > upper or not 0 < alpha < 1:
        raise ValueError("Invalid bounds or significance level")
    values = tuple(rational(x) for x in observations)
    if not values or any(x < lower or x > upper for x in values):
        raise ValueError("Empty sample or observation outside declared bounds")
    mean = sum(values, Fraction()) / len(values)
    radius = float(upper - lower) * math.sqrt(math.log(2 / alpha) / (2 * len(values)))
    return mean, max(float(lower), float(mean) - radius), min(float(upper), float(mean) + radius)


def paired_differences(pairs):
    """Preserve pairing when comparing matched observations."""
    result = []
    for pair in pairs:
        if not isinstance(pair, (tuple, list)) or len(pair) != 2:
            raise ValueError("Expected pairs")
        result.append(rational(pair[0]) - rational(pair[1]))
    return result
