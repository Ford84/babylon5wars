"""Exact finite probability operations for abstract research examples.

No game statistics, valuation weights, random sampling or published CP are inputs.
States must be hashable. Probabilities and rewards are rational numbers.
"""
from collections import defaultdict
from fractions import Fraction


def rational(value):
    if isinstance(value, bool) or not isinstance(value, (int, Fraction, str)):
        raise TypeError("Use integers, fractions or rational strings")
    return Fraction(value)


def distribution(masses):
    """Validate a non-empty probability distribution without renormalising."""
    result = {}
    for state, raw in masses.items():
        p = rational(raw)
        if p < 0:
            raise ValueError("Negative probability")
        if p:
            result[state] = p
    if sum(result.values(), Fraction()) != 1:
        raise ValueError("Probability mass must equal one")
    return result


def uniform(outcomes):
    outcomes = tuple(outcomes)
    if not outcomes or len(set(outcomes)) != len(outcomes):
        raise ValueError("Uniform outcomes must be non-empty and distinct")
    return distribution({x: Fraction(1, len(outcomes)) for x in outcomes})


def expectation(masses, measure):
    return sum((p * rational(measure(x)) for x, p in distribution(masses).items()), Fraction())


def variance(masses, measure):
    masses = distribution(masses)
    mean = expectation(masses, measure)
    return expectation(masses, lambda x: (rational(measure(x)) - mean) ** 2)


def advance(masses, kernel):
    """Apply a conditional transition kernel to each possible current state."""
    result = defaultdict(Fraction)
    for state, p in distribution(masses).items():
        for next_state, conditional in distribution(kernel(state)).items():
            result[next_state] += p * conditional
    return distribution(result)


def sequence(initial, kernels):
    """Apply transitions in order, retaining the distribution at each step."""
    history = [distribution(initial)]
    for kernel in kernels:
        history.append(advance(history[-1], kernel))
    return history


def independent_sum(left, right):
    """Convolve independent numeric outcomes. Independence is a caller assumption."""
    left, right = distribution(left), distribution(right)
    result = defaultdict(Fraction)
    for a, pa in left.items():
        for b, pb in right.items():
            result[rational(a) + rational(b)] += pa * pb
    return distribution(result)


def probability(masses, predicate):
    return expectation(masses, lambda state: int(bool(predicate(state))))
