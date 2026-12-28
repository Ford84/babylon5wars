"""Conditional platform resource trajectories. No Combat Point conversion."""
from fractions import Fraction as F
from resource_study import load, evaluate, IDS
from degradation import study

def trajectory(row, *, speed, change, free_thrust, losses, competing, section, damage, protection):
    if len(losses)!=len(competing) or len(losses)!=len(damage):
        raise ValueError("Unequal horizon")
    if min(section,protection)<0 or any(x<0 for x in damage):
        raise ValueError("Invalid protection state")
    remaining=section
    rows=[]
    for t,(loss,other,impact) in enumerate(zip(losses,competing,damage),1):
        result=evaluate(row,speed=speed,speed_change=change,free_thrust=free_thrust,
                        reactor_loss=loss,other_power=other)
        # Synthetic section exposure after protection, persistent and bounded.
        remaining=max(0,remaining-max(0,impact-protection))
        rows.append(dict(turn=t,budget_feasible=result['feasible'],balance=result['balance'],
                         turn_thrust=result['turn_thrust'],delay=result['turn_delay'],
                         section_remaining=remaining))
    return rows

def manifest(records):
    by_id={r['id']:r for r in records}
    result={}
    for id in IDS:
        h=by_id[id]['hangar']
        # Inventory only. Capacity is never added to host performance.
        result[id]={k:h.get(k) for k in ('fighters','shuttles','flyers')}
    return result

def run(records):
    hulls=load(records)
    scenarios={
      'steady':dict(change=0,losses=[0]*3,competing=[0]*3,damage=[0]*3),
      'pressure':dict(change=1,losses=[0,2,4],competing=[0,2,4],damage=[3,5,7]),
      'reduced_pressure':dict(change=1,losses=[0,1,2],competing=[0,1,2],damage=[2,3,4])}
    return dict(
      trajectories={id:{name:trajectory(row,speed=9,free_thrust=6,section=20,protection=3,**args)
                        for name,args in scenarios.items()} for id,row in hulls.items()},
      embarked_inventory=manifest(records),
      abstract_redundancy=study([(2,4),(2,4)],2,3,F(1,10),F(1,10)))

if __name__=='__main__':
    import json,sys
    from pathlib import Path
    print(json.dumps(run(json.loads(Path(sys.argv[1]).read_text())),default=str,indent=2))
