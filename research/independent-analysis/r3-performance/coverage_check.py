"""Exact coverage audit for fixed-n Bernoulli Hoeffding intervals."""
from fractions import Fraction
from math import comb
from sampling import bounded_mean_interval


def coverage(n, p, alpha):
    if type(n) is not int or n < 1:
        raise ValueError("Positive fixed sample size required")
    p = Fraction(p)
    if not 0 <= p <= 1:
        raise ValueError("Invalid Bernoulli probability")
    total = Fraction()
    for successes in range(n + 1):
        # The interval depends only on the number of successes.
        values = [1] * successes + [0] * (n - successes)
        _, low, high = bounded_mean_interval(values, 0, 1, alpha)
        if low <= float(p) <= high:
            total += comb(n, successes) * p ** successes * (1 - p) ** (n - successes)
    return total


if __name__ == "__main__":
    for n in (5, 10, 30):
        for p in ("1/10", "1/2", "9/10"):
            print(n, p, str(coverage(n, p, 0.05)))
