"""Abstract tabletop EW resource accounting, Compendium pp15–16."""

def extra_cost(original, count):
    if type(original) is not int or type(count) is not int or min(original,count)<0:
        raise ValueError("Nonnegative integer rating and purchase count required")
    return count*original + count*(count+1)//2

def output(original, current, purchased=0, *, powered=True):
    if type(current) is not int or type(original) is not int or original<0 or current>original:
        raise ValueError("Invalid sensor state")
    cost=extra_cost(original,purchased)
    if not powered:
        if purchased:
            raise ValueError("Unpowered array cannot purchase output")
        return 0,0
    return max(0,current+purchased),cost

def pool(arrays, *, base_power, base=False):
    """Arrays contain original, current, purchased and powered fields."""
    if type(base_power) is not int or base_power<0:
        raise ValueError("Invalid power budget")
    results=[output(**a) for a in arrays]
    if not base and any(a.get('purchased',0) and a.get('powered',True)
                        and max(0,a['current'])<max([0]+[b['current'] for b in arrays if b.get('powered',True)])
                        for a in arrays):
        raise ValueError("Ship may boost only its strongest current array")
    cost=sum(c for _,c in results)
    if cost>base_power:
        raise ValueError("Power budget exceeded")
    return sum(n for n,_ in results),base_power-cost

def allocate(total, defensive, other):
    """Record expenditure in abstract categories without assigning targets."""
    values=[total,defensive,*other]
    if any(type(n) is not int or n<0 for n in values) or defensive+sum(other)>total:
        raise ValueError("Invalid allocation")
    return total-defensive-sum(other)
