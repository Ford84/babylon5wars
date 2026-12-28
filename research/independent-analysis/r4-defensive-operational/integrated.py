"""Controlled tabletop resource-state experiments. Inputs are adjudicated events."""
from dataclasses import dataclass, replace
from fractions import Fraction
from ew import extra_cost, output as sensor_output, pool
from power import budget

@dataclass(frozen=True)
class State:
    surplus: int
    reactor_loss: int
    systems: tuple  # (name, power cost, destroyed)
    sensors: tuple  # (original, current, powered)
    speed: int
    section_boxes: int
    reactor_running: bool = True

def step(state, *, off=(), purchases=(), spent=(), section_damage=0,
         sensor_losses=(), reactor_loss=0):
    if min(state.speed,state.section_boxes,section_damage,reactor_loss)<0:
        raise ValueError("Negative state or event")
    systems={name:(cost,dead) for name,cost,dead in state.systems}
    if len(systems)!=len(state.systems) or not set(off)<=systems.keys():
        raise ValueError("Invalid system list")
    if any(systems[k][1] for k in off):
        raise ValueError("Destroyed systems cannot release power")
    balance=budget(state.surplus,state.reactor_loss,systems,off)
    if not state.reactor_running or balance<0:
        if purchases or spent:
            raise ValueError("No discretionary power during shutdown")
        return replace(state,section_boxes=max(0,state.section_boxes-section_damage),
                       reactor_loss=state.reactor_loss+reactor_loss,reactor_running=False),0,0
    if len(purchases)!=len(state.sensors) or len(sensor_losses)!=len(state.sensors):
        raise ValueError("Array counts differ")
    pool([dict(original=o,current=c,powered=p,purchased=b) for (o,c,p),b in zip(state.sensors,purchases)],base_power=balance)
    cost=0
    output=0
    sensors=[]
    for (original,current,powered),buy,loss in zip(state.sensors,purchases,sensor_losses):
        if min(buy,loss,original)<0 or (buy and not powered):
            raise ValueError("Invalid sensor event")
        cost+=extra_cost(original,buy)
        output+=sensor_output(original,current,buy,powered=powered)[0]
        sensors.append((original,current-loss,powered))
    if any(type(n) is not int or n<0 for n in spent):
        raise ValueError("Invalid expenditure")
    remaining=balance-cost-sum(spent)
    if remaining<0:
        raise ValueError("Power spent twice or unavailable")
    return replace(state,reactor_loss=state.reactor_loss+reactor_loss,
                   sensors=tuple(sensors),section_boxes=max(0,state.section_boxes-section_damage)),remaining,output

def survival_independent(probabilities):
    """Illustrative independent availability only. Dependence must be supplied separately."""
    result=Fraction(1)
    for p in probabilities:
        p=Fraction(p)
        if not 0<=p<=1: raise ValueError("Probability")
        result*=1-p
    return 1-result
