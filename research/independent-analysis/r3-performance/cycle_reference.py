"""Restricted generic multi-turn firing cycle."""
def next_ready(last_fired, interval, shutdown_turns=()):
    if type(last_fired) is not int or type(interval) is not int or last_fired < 1 or interval < 2:
        raise ValueError("Expected positive turn and multi-turn interval")
    turns = tuple(shutdown_turns)
    if any(type(t) is not int or t < last_fired for t in turns):
        raise ValueError("Invalid shutdown turn")
    return max((last_fired, *turns)) + interval
