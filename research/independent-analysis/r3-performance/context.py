"""Context mixtures for abstract outcomes, with exact variance decomposition."""
from collections import defaultdict
from fractions import Fraction
from metrics import numeric_distribution
from probability import distribution, expectation, variance


def mixture(context_weights, conditional):
    weights = distribution(context_weights)
    if set(weights) != set(conditional):
        raise ValueError("Each positive-weight context needs one distribution")
    result = defaultdict(Fraction)
    for context, weight in weights.items():
        for value, mass in numeric_distribution(conditional[context]).items():
            result[value] += weight * mass
    return distribution(result)


def decomposition(context_weights, conditional):
    weights = distribution(context_weights)
    combined = mixture(weights, conditional)
    means = {key: expectation(conditional[key], lambda x: x) for key in weights}
    overall = expectation(combined, lambda x: x)
    within = sum((weights[key] * variance(conditional[key], lambda x: x)
                  for key in weights), Fraction())
    between = sum((weights[key] * (means[key] - overall) ** 2
                   for key in weights), Fraction())
    return overall, within, between
