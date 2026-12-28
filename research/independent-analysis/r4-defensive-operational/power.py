"""Abstract tabletop power accounting, Compendium pp11–12."""

def integer(n):
    if type(n) is not int:
        raise ValueError("Integer required")
    return n

def budget(extra, reactor_loss, systems, off=()):
    """extra is signed baseline surplus. systems maps ID to (cost, destroyed)."""
    integer(extra)
    if integer(reactor_loss)<0:
        raise ValueError("Negative loss")
    off=set(off)
    if not off<=systems.keys():
        raise ValueError("Unknown system")
    recovered=0
    for key,(cost,destroyed) in systems.items():
        if integer(cost)<0 or type(destroyed) is not bool:
            raise ValueError("Invalid system")
        if key in off:
            if destroyed:
                raise ValueError("Destroyed allocation cannot be recovered")
            recovered+=cost
    return extra-reactor_loss+recovered

def allocate(available, expenditures):
    integer(available)
    if any(integer(n)<0 for n in expenditures):
        raise ValueError("Negative expenditure")
    remaining=available-sum(expenditures)
    if remaining<0:
        raise ValueError("Power shortage")
    return remaining

def reactor_loss_outcome(*, base=False, primary=False, exception=None):
    if exception is not None:
        return exception
    if base:
        return "base destroyed" if primary else "section destroyed"
    return "ship destroyed"

def power_state(balance, *, recoverable):
    integer(balance)
    if integer(recoverable)<0:
        raise ValueError("Negative recoverable power")
    return "shutdown" if balance+recoverable<0 else "allocation possible"
