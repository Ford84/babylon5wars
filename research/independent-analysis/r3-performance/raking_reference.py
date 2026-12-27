"""Split a printed raking damage total into ten-point sub-volleys."""


def volleys(total):
    if type(total) is not int or total < 0:
        raise ValueError("Non-negative integer damage required")
    count, remainder = divmod(total, 10)
    return [10] * count + ([remainder] if remainder else [])
