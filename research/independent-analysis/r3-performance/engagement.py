"""Controlled experiments on five identified sheets. Run after the source gate."""
from fractions import Fraction as F
from functools import lru_cache
from pathlib import Path
import json
from source_gate import audit, CARDS, bears, BOOK
from effects import fire_control, schedule, intercept, mine, mine_damage, dropout, plasma
from targeting_reference import threshold
from pulse_reference import distribution
from primus_comparison import damage
from probability import expectation, variance
from scenario import resolve_inputs


CLAIM = 'Raw conventional output in the controlled R3 study'
CASES={'base':(0,()),'web':(4,()),'shutdown':(0,(2,))}
RANGES=(1,5,9)
DEFENCE,OEW,DEW,TURNS=15,1,0,12
PULSES = ('heavy-pulse-cannon','light-pulse-cannon')


def release(studies):
    registry={}
    for name,row in studies.items():
        registry[name]=dict(schema='r2-input-v1',id=name,population='starship',
            source_revision=row['sha256'], rules_revision=BOOK,claim=CLAIM,
            decision='eligible',evidence=['Ships of the Fleet PDF p'+str(row['fleet_page']),row['id']+' p1, source-results.json',
                'Compendium pp33–39, 42, 46–49, 68–71, 77–78, 83'],open_issues=[],
            configuration=row['id'], fields=['mount sector','printed conventional card'],
            exclusions=['plasma-accelerator','energy-mine','electro-pulse-gun','interceptor-mk-ii'],
            inventory_restrictions=row['inventory_issues'])
    spec=dict(schema='r2-scenario-v1',id='r3-fixed-v1',population='starship',
        objective=CLAIM, policy='Fire each eligible mount on readiness, ordinary modes',
        environment='Fixed relative bearings, clear space, capital target defence 15, OEW 1',
        rules_revision=BOOK,outcome='Raw damage including misses',resolution_order='Compendium pp33–39',
        horizon=TURNS,inputs=sorted(registry),
        conditions=dict(defence=DEFENCE,oew=OEW,dew=DEW,lock=True,los=True,ranges=RANGES,
                        target='capital',fixed=True,attrition=False,armour=False,
                        cases={k:dict(web=w,unpowered_turns=o) for k,(w,o) in CASES.items()}),
        orders=dict(initial_ready=True,fire_on_readiness=True,twin_shots=2,
                    lasers='raking',active_defence=False,independent_rolls=True))
    resolve_inputs(spec,registry)
    return registry,spec


@lru_cache(None)
def shot_law(card,distance,web=0,active=0):
    _,step,interval,_,_,_,label=CARDS[card]
    t=threshold(DEFENCE,OEW,DEW,fire_control(card,'capital'),distance,interval,True,-web-active,penalty_per_step=step)
    if t<=0: return {0:F(1)}
    if t>20: raise ValueError('Outside ordinary study')
    if card in PULSES:
        masses=distribution(t,4,6)
        unit=int(label.split()[0])
        return {x*unit:p for x,p in masses.items()}
    dice,bonus=map(int,label.split('d10+'))
    p=F(t,20)
    masses={v:q*p for v,q in damage(dice,bonus).items()}
    masses[0]=1-p
    return masses


@lru_cache(None)
def moments(card,distance,web=0,active=0):
    masses=shot_law(card,distance,web,active)
    return expectation(masses,lambda v:v),variance(masses,lambda v:v)


def panel(row,bearing,distance,web=0,off=()):
    mean=var=F(0)
    shots=0
    for n,key,card,u,w,start,width in row['mounts']:
        if not bears((start,width),bearing) or card in row['exclusions']: continue
        count=len(schedule(TURNS,CARDS[card][4],off=off))*(2 if card=='twin-array' else 1)
        a,b=moments(card,distance,web)
        mean+=count*a
        var+=count*b
        shots+=count
    return dict(available_shots=shots,mean=mean,variance=var)


def ring(distance):
    """Group equivalent hexes. Each side starts at a vertex and excludes the next."""
    if distance<1: raise ValueError('Use previous positions for the same hex')
    for axis in range(0,360,60):
        yield axis, (0,)
        if distance>2:
            yield axis+15, tuple(range(1,(distance+1)//2))
            yield axis+45, tuple(range(distance//2+1,distance))
        if distance%2==0:
            yield axis+30, (distance//2,)


def run():
    source=audit()
    frozen=json.loads(Path(__file__).with_name('source-results.json').read_text())
    if source!=frozen: raise ValueError('Source evidence changed')
    registry,spec=release(source['studies'])
    rows=[]
    for name,rec in registry.items():
        row=dict(source['studies'][name],exclusions=rec['exclusions'])
        for distance in RANGES:
            for bearing,offsets in ring(distance):
                for case,(web,off) in CASES.items():
                    rows.append(dict(sheet=name,probe=bearing,side_offsets=offsets,range=distance,case=case,
                                     **panel(row,bearing,distance,web,off)))
    ring_means={name:{case:[sum(x['mean']*len(x['side_offsets']) for x in rows
                                   if (x['sheet'],x['case'],x['range'])==(name,case,d))/(6*d)
                             for d in RANGES] for case in CASES} for name in registry}
    return dict(registry=registry,scenario=spec,ring_means=ring_means,panels=rows,
        mine_at_aim={r:sum(p*mine_damage(k[1]) for k,p in mine(r).items() if k) for r in (1,3,50)},
        ep_given_hit=[dropout('fighter',i) for i in range(4)],
        plasma_at_five_armour_five={b:[plasma(c,5,5,full_bonus=b) for c in (1,2,3)] for b in (5,12)},
        pulse_against_defence={k:moments('heavy-pulse-cannon',5,active=intercept([-2]*k,'conventional'))[0]
                              for k in (0,1,2,3)})


if __name__=='__main__':
    report=run()
    panels=report.pop('panels')
    print(json.dumps(report,default=str,indent=2)[:-2]+',\n  "panels": [')
    print(',\n'.join('    '+json.dumps(r,default=str) for r in panels))
    print('  ]\n}')
