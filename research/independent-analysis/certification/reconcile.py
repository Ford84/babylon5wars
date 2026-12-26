"""Compare candidate observations without using registered values to choose nearest labels."""
from panels import panel,details
from callouts import apply
from custom import campaign,custom
from inspect_fields import *
raw=json.loads(Path(sys.argv[2]).read_bytes())
copies=custom(sys.argv[3])
def spatial(words):
    lines=[]
    for a,b,c,d,t in sorted(words,key=lambda w:w[1]+w[3]):
        y=(b+d)/2
        if not lines or y-lines[-1][0]>2:lines.append((y,[]))
        if a<103:lines[-1][1].append((a,t))
    return '\n'.join(' '.join(t for a,t in sorted(row)) for _,row in lines)
def groups(i,sectors):
    axes={'marcanos':'p c f a s','jastat':'fp ap f c as fs','jadul':'p c f s','orion':'fp ap f c a as fs','kraken':'fp ap c f a as fs','daverous':'p a f c s','freedom':'p f c a s','worthus':'p ap fp c a f as fs s'}
    names=dict(p='port',s='starboard',c='primary',a='aft',f='forward',fp='forward_port',fs='forward_starboard',ap='aft_port',**{'as':'aft_starboard'})
    return {names[k]:v for k,v in zip(axes[i.split('-')[1]].split(),sectors,strict=True)}
def charts(t):
    result={}
    t=t.replace('–','-').replace('−','-')
    for m in re.finditer(r'(?m)^[ \t]*((FORWARD|SIDE|AFT|PRIMARY|SECTION|PORT|STARBOARD) HITS|HIT LOCATIONS?)\s*',t):
        key=(m[2] or 'PRIMARY').lower()
        block=[]
        pos=m.end()
        while True:
            z=re.match(r'(\d+)(?:\s*-\s*(\d+))?[ 	]*:?[ 	]*\s*([^\n]+)\s*',t[pos:])
            if not z:break
            block.append([int(z[1]),int(z[2] or z[1]),z[3].strip()])
            pos+=z.end()
            if block[-1][1]>=20:break
        result[key]=block
    return {k:sorted(v) for k,v in result.items()}

def assign(points,systems,limit):
    if not points or not systems:return {}
    def dist(s,p):
        x,y=p[:2]
        return min(hypot(max(0,a-x,x-c),max(0,b-y,y-d)) for a,b,c,d in (b['rect'] for b in s['damageBoxes']))
    D=np.array([[dist(s,p) for p in points] for s in systems])
    ii,jj=linear_sum_assignment(np.where(D<=limit,D,1e6) if limit>30 else np.minimum(D,limit+1))
    return {systems[u]['id']:points[v] for u,v in zip(ii,jj) if D[u,v]<=limit}
def analyse(i):
    h=H[i];circles,sectors,t,_,words=raw[i]
    systems=h['scs']['systems'];mounts={m['id']:m['arc'] for m in h['weaponMounts']}
    badges=assign(circles,systems,30)
    arcs=assign(sectors,[s for s in systems if s['id'] in mounts],85)
    tables=charts(t)
    for name,block in charts(spatial(words)).items():
        if block and block[-1][1]==20:tables[name]=block
    if "section" in tables:
        g=groups(i,sectors)
        arcs={m["id"]:g[m["section"]] for m in h["weaponMounts"]}
    armour={};sector={};chart={}
    if i.startswith("centauri-light-transport-v1"):tables["primary"]=charts(spatial([w for w in words if w[1]<420]))["primary"]
    for name,lo,hi in [("tradana",9,10),("rolentha",8,9)]:
        if name in i:
            assert f"hit on {lo}-{hi}" in t
            tables["primary"][0][1]=lo-1
            tables["primary"].insert(1,[lo,hi,"Jammer"])
    for s in systems:
        k=s['id']
        if 'section' in tables:
            n={'marcanos':(4,5),'jastat':(5,6),'jadul':(3,5),'orion':(4,6),'kraken':(5,7),'daverous':(4,4),'freedom':(5,5),'worthus':(5,6)}[i.split('-')[1]][int(s['section']=='primary')]
            armour[k]=['group',n]
        elif k in badges:armour[k]=['badge',badges[k][2]]
        else:armour[k]=['missing',None]
    armour.update(panel(i,systems))
    details(i,systems,armour,arcs,sectors,t)
    apply(i,arcs,sectors,mounts)
    draft=campaign(i,armour,arcs,copies)
    if "planet-killer" in i:
        assert "Fires only into the row" in t
        arcs["planet_cracker_beam"]=(None,None,0,0)
    for s in systems:
        k=s["id"]
        if k in mounts:
            ar=mounts[k]
            if k in arcs:
                x,y,u,w=arcs[k]
                err=max(delta(u,ar['start']),delta(u+w,ar['end']),180 if abs(w-ar["coverageDegrees"])>180 else 0)
                if ar["coverageDegrees"]==w==360:err=0
                sector[k]=[round(u,1),round(w,1),round(err,1)]
            else:sector[k]=None
    if i.startswith("confederation-"):
        tables=dict(forward=[[1,3,"F shields"],[4,5,"F photon"],[6,9,"F weapons"],[10,18,"Fwd structure"],[19,20,"Primary"]],
                    aft=[[1,3,"Thrusters"],[4,5,"A shields"],[6,7,"A photon"],[8,8,"A weapons"],[9,12,"Warp"],[13,18,"Aft structure"],[19,20,"Primary"]],
                    primary=[[1,8,"Primary structure"],[9,9,"Tractor / jump"],[10,11,"Shield generator"],[12,13,"Sensors"],[14,15,"Hangar"],[16,17,"Engine"],[18,19,"Reactor"],[20,20,"C & C"]])
    for key,v in h['hitCharts'].items():
        table=tables.get(key,tables.get('side' if key in ['port','starboard'] and 'side' in tables else 'section',[]) if key!='primary' else [])
        chart[key]=table
    armour.update(panel(i,systems))
    assert set(chart)==set(h["hitCharts"])
    return dict(id=i,armour=armour,sector=sector,chart=chart,draft=draft)
out=[analyse(i) for i in raw]
def emit(name,data):
    (here/name).write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in data))
emit('armour.jsonl',({'id':r['id'],'systems':r['armour']} for r in out))
from labels import equivalent
records=[];totals=Counter();holds=[]
for r in out:
    i=r['id'];h=H[i]
    assert set(r['sector'])=={m['id'] for m in h['weaponMounts']}
    assert set(r['armour'])=={s['id'] for s in h['scs']['systems']}
    if r['draft']:assert r['draft']==h['hitCharts']
    flags={}
    for s in h['scs']['systems']:
        k=s['id'];basis,v=r['armour'][k]
        assert basis!='missing'
        if v!=s['armour']:flags['armour/'+k]=[basis,v,s['armour']]
        totals['armour '+('absent' if v is None else 'same' if s['armour']==v else 'different')]+=1
    for k,q in r['sector'].items():
        assert q is not None
        if q[2]>10:flags['arc/'+k]=q
        totals['arc '+('review' if q[2]>10 else 'consistent')]+=1
    result={}
    for k,w in h['hitCharts'].items():
        assert [j for a,b,*_ in w for j in range(a,b+1)]==list(range(1,21))
        obs=r['chart'][k]
        diff=[]
        for j in range(1,21):
            labels=[z for a,b,z in obs if a<=j<=b]
            key=next(z for a,b,z,*_ in w if a<=j<=b)
            if len(labels)!=1 or not equivalent(labels[0],key,k):diff.append(j)
        shape=[q[:2] for q in obs]==[q[:2] for q in w]
        status='intervals' if not shape else 'targets' if diff else 'consistent'
        totals['chart '+status]+=1
        if diff or not shape:flags['chart/'+k]=[status,diff]
        result[k]=[status,obs]
    records.append(dict(id=i,arc=r['sector'],charts=result))
    if flags:holds.append(dict(id=i,flags=flags))
emit('combat.jsonl',records)
emit('differences.jsonl',holds)
print(totals,len(holds))
