"""Reference distribution for a transcribed printed game statistic."""
from fractions import Fraction
from metrics import summary


def printed_damage():
    return {value: Fraction(1, 10) for value in range(5, 15)}


def report():
    return summary(printed_damage(), 10)


if __name__ == "__main__":
    for key, value in report().items():
        print(f"{key}: {value}")
