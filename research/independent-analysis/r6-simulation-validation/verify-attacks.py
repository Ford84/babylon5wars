"""Check bounded arithmetic for recorded simulator attacks."""
import collections,json,math,sys

def review(path):
    runs=json.load(open(path))
    result={}
    for scenario,events in runs.items():
        count=collections.Counter()
        issues=[]
        for e in events:
            for a in e['attacks']:
                b=a.get('breakdown') or {}
                if isinstance(a.get('roll'),int) and isinstance(a.get('targetNumber'),int):
                    count['hit']+=1
                    if a['hit']!=(a['roll']<=a['targetNumber']): issues.append(('hit',a['id']))
                if b.get('rangeStepHexes') and isinstance(b.get('distance'),int) and b.get('lockedOn') is True:
                    expected=math.ceil(b['distance']/b['rangeStepHexes'])*b['rangeStepPenalty']
                    count['range']+=1
                    if expected!=b.get('rangePenalty'): issues.append(('range',a['id'],expected,b.get('rangePenalty')))
                dr=a.get('damageResult') or {}
                f=dr.get('formula') or {}
                dice=dr.get('dice') or []
                if dice and f.get('count')==len(dice) and all(isinstance(x,int) for x in dice) and isinstance(f.get('bonus'),int):
                    count['raw_dice']+=1
                    if sum(dice)+f['bonus']!=dr.get('raw'): issues.append(('raw',a['id']))
        result[scenario]=dict(counts=dict(count),issues=issues)
    return result

if __name__=='__main__':
    result=review(sys.argv[1])
    print(json.dumps(result,indent=2))
    if any(r['issues'] for r in result.values()):sys.exit(1)
