"""Bounded ordinary tabletop damage allocation, Compendium pp40–41."""

def ordinary_volley(damage, shield, armour, boxes, structure_armour, *, structure_exists=True):
    values = (damage, shield, armour, boxes, structure_armour)
    if any(type(x) is not int or x < 0 for x in values):
        raise ValueError("Nonnegative integer values required")
    if not boxes:
        raise ValueError("Select a surviving system or structure first")
    after_shield = max(0, damage - shield)
    after_armour = max(0, after_shield - armour)
    marked = min(boxes, after_armour)
    excess = max(0, after_armour - boxes)
    structure_damage = max(0, excess - structure_armour)
    return dict(system=marked, structure=structure_damage,
                destination="section" if structure_exists else "primary")

def raking_protection(volley, shield, armour):
    """Fixed surviving location within one rake, with no prior protection paid."""
    if any(type(x) is not int or x < 0 for x in (volley, shield, armour)):
        raise ValueError("Nonnegative integers required")
    return max(0, volley - shield - armour)
