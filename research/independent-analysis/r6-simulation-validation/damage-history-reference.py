"""Summarise all captured turn-end damage marks and per-step changes."""
import json,sys,collections

def snapshot(state):
    result={}
    for ship in state['ships']:
        t=ship['private_state']['trial']
        tracks=t['condition']['damage']['tracks']
        result[ship['id']]={'hull':t['libraryId'],
            'marked':{k:v.get('marked',0) for k,v in tracks.items() if v.get('marked',0)}}
    return result

def audit(path):
    data=json.load(open(path));ledger=data['ledger']
    previous=snapshot(ledger['initial']);steps=[];turns={}
    counts=collections.Counter()
    for step in ledger['steps']:
        now=snapshot(step['state']); changes=[]
        for ship in now:
            a=previous.get(ship,{}).get('marked',{});b=now[ship]['marked']
            for system in sorted(a.keys()|b.keys()):
                delta=b.get(system,0)-a.get(system,0)
                if delta:changes.append({'ship':ship,'system':system,'before':a.get(system,0),'after':b.get(system,0),'delta':delta})
        types=collections.Counter(e['type'] for e in step['events']);counts.update(types)
        if changes:steps.append({'turn':step['turn'],'phase':step['phase'],'events':dict(types),'changes':changes})
        turns[step['turn']]=now;previous=now
    return {'scenario':ledger['scenario'],'seed':ledger['seed'],'stop':data['result']['stop'],
            'winner':data['result']['winner'],'initial':snapshot(ledger['initial']),
            'last_state_by_action_turn':turns,'changed_steps':steps,'event_counts':dict(counts)}

if __name__=='__main__':
    rows=[audit(p) for p in sys.argv[1:]]
    print(json.dumps({x['scenario']:x for x in rows},indent=2))
