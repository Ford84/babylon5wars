"""Abstract protection budgets for tabletop damage totals."""
def nonnegative(*values):
    if any(type(v) is not int or v < 0 for v in values):
        raise ValueError("Nonnegative integer values required")

def shielded_total(total, covering):
    nonnegative(total,*covering)
    return max(0,total-max(covering,default=0))

def separate_totals(totals, covering):
    covering=tuple(covering)
    return [shielded_total(t,covering) for t in totals]

def bulkhead(penetrated, boxes, *, use):
    nonnegative(penetrated,boxes)
    absorbed=min(penetrated,boxes) if use else 0
    return absorbed,penetrated-absorbed

def armour_value(permanent, assigned, *, permanent_reduction=0):
    nonnegative(permanent,assigned,permanent_reduction)
    return max(0,permanent-permanent_reduction)+assigned

def adaptive_budget(capacity, assignments):
    nonnegative(capacity,*assignments.values())
    used=sum(assignments.values())
    if used>capacity:
        raise ValueError("Adaptive capacity exceeded")
    return capacity-used
