"""Rebuild six reviewed mobile Minbari candidate bundles from exact source PDF bytes."""
import argparse, collections, hashlib, json, math, pathlib, runpy, zipfile
import fitz
ROOT=pathlib.Path(__file__).resolve().parent
base=runpy.run_path(str(ROOT/'prepare-minbari-existing-batch.py'))
W=dict(nl='neutron-laser',fu='fusion-cannon',ep='electro-pulse-gun',sh='shock-cannon',gn='gravity-net',md='molecular-disruptor')
AR=base['AR']
def groups(page):
    rects=[tuple(round(c,4) for c in x['rect']) for x in page.get_drawings() if x['type']=='f' and abs(x['rect'].width-6.75)<.05 and abs(x['rect'].height-6.75)<.05]
    assert len(set(rects))==len(rects)
    todo=set(range(len(rects))); result=[]
    while todo:
        i=todo.pop(); grp=[i]; queue=[i]
        while queue:
            a=queue.pop(); x,y,_,_=rects[a]
            neighbors=[b for b in todo if (abs(rects[b][0]-x)<.02 and abs(abs(rects[b][1]-y)-6.75)<.02) or (abs(rects[b][1]-y)<.02 and abs(abs(rects[b][0]-x)-6.75)<.02)]
            for b in neighbors: todo.remove(b);grp.append(b);queue.append(b)
        result.append(sorted([rects[i] for i in grp],key=lambda r:(round(r[1],2),r[0])))
    return sorted(result,key=lambda g:(round(min(r[1] for r in g),1),min(r[0] for r in g)))
def prepare(z,d,out):
    slug=d['slug']; sha=d['sha']; doc=base['original'](z,d['member'],sha);page=doc[0]
    g=groups(page);used=[];systems=[];mounts=[];craft=[]
    def track(gs,id):
        ix=list(map(int,str(gs).split('+')));used.extend(ix)
        rr=sorted([r for i in ix for r in g[i]],key=lambda r:(round(r[1],2),r[0]))
        rows=[];ly=None
        for r in rr:
            if ly is None or abs(r[1]-ly)>.03:rows.append(0);ly=r[1]
            rows[-1]+=1
        return dict(id=id,boxes=len(rr),rows=rows,damageBoxes=[dict(id=id+':'+str(i+1),rect=r) for i,r in enumerate(rr)])
    for line in d['systems'].split(';'):
        gs,id,k,sec,arm,rating=line.split();s=track(gs,id);s.update(kind=k,section=sec,armour=int(arm),verified=True)
        if k in ('thruster','engine','hangar','sensor'):s['iconValue']=int(rating)
        if k=='sensor':s.update(sensorStrength=int(rating),powerRequired=4)
        if k in ('jump-engine','jammer'):s['powerRequired']=int(rating)
        if k=='cargo':s.update(displayName='Cargo Hold '+id[-1].upper(),transferRate=int(rating))
        if k=='tractor':s.update(powerRequirement='variable',sourcePowerMark='?')
        systems.append(s)
    rev='Version 2: 2E/'+d['revision'];sid='minbari-'+slug+'-v2-2e-'+d['revision'].lower()
    for line in d['mounts'].split(';'):
        gs,code,n,sec,arm,arc=line.split();n=int(n);arm=int(arm);id=code+'_'+str(n);w=W[code]
        s=track(gs,id);s.update(kind='weapon',section=sec,armour=arm,verified=True,weaponCardId=w,mountNumber=n,displayName=w.replace('-',' ').title()+' · Mount '+str(n))
        start,end,coverage,orientation=AR[arc];source=d['name']+' '+rev+' SCS p.1 printed sector; mount '+str(n)
        if slug=='shargoti' and n==33:s['displayName']='Fusion Cannon · Mount 11 (second printed 11; internal 33)';source+=' (second printed number 11)'
        systems.append(s);mounts.append(dict(id=id,mountNumber=n,weaponId=w,section=sec,armour=arm,damageBoxes=s['boxes'],arc=dict(start=start,end=end,coverageDegrees=coverage,orientation=orientation,verified=True,source=source)))
    ctype=d['craftType']
    craft=[track(gs,ctype+'_flyer_'+str(i+1)) for i,gs in enumerate(d['craft'])]
    assert sorted(used)==list(range(len(g))) and all(t['boxes']==16 for t in craft),slug
    rr=[tuple(b['rect']) for t in systems+craft for b in t['damageBoxes']]
    assert len(rr)==len(set(rr))==sum(map(len,g))
    total=sum(t['boxes'] for t in systems);assert total==d['boxes'],(slug,total)
    year,cp,ram,jump,init,extra,sensors,eff,acc,pivot,roll,cost,delay,fwd,side,rate,fighters,fly=d['stats'].split()
    cost,delay=tuple(map(int,cost.split('/'))),tuple(map(int,delay.split('/')))
    fwd,side,rate,fighters,fly=map(int,(fwd,side,rate,fighters,fly))
    ratio=lambda r:dict(numerator=r[0],denominator=r[1]);table=lambda r:[math.ceil(n*r[0]/r[1]) for n in range(1,13)]
    src=dict(publication=d['name']+' SCS — Ships of the Fleet',revision=rev,page=1,archiveMember='Minbari/'+d['member'],sha256=sha,classification='official-aog')
    rec=dict(schemaVersion=2,id=sid,name=d['name'],faction='Minbari',**{'class':{'H':'heavy_combat','M':'medium','C':'capital'}[d['cls']]},dataRevision=1,source=src,serviceYear=int(year),combatPoints=int(cp),rammingFactor=int(ram),jumpDelay=None if jump=='-' else int(jump),initiativeBonus=int(init),extraPower=int(extra),sensorStrength=int(sensors),engineEfficiency=dict(power=int(eff),thrust=1),accelerationCost=int(acc),pivotCost=[int(pivot)]*2,rollCost=[int(roll)]*2,turnCost=table(cost),turnDelay=table(delay),turnCostRatio=ratio(cost),turnDelayRatio=ratio(delay),defence=dict(forward=fwd,aft=fwd,port=side,starboard=side),graviticDrive=True,agile=False,shuttles=0,hangarRate=rate,hangar=dict(fighters=fighters,shuttles=0),fighterComplement=[],weapons=[dict(id=k,mounts=v) for k,v in collections.Counter(m['weaponId'] for m in mounts).items()],weaponMounts=mounts,scs=dict(systems=systems,sections=['forward','aft','primary']+(['port','starboard'] if d['cls']=='C' else []),source={'sha256':sha}),scsImage='/images/'+slug+'-v2-schematic.svg',modelUrl='/models/ships/'+d['model']+'.glb.gz',modelFormat='glb-gzip',reuseModel=True,modelConfig=dict(mapSize=d['size'],mapRotation=[0,0,0],previewSize=28,previewRotation=[0,0,0]),selectable=False,automaticCombatReady=False,verification=dict(sourceReviewed=False,readyForCombat=False,browserVerified=False,sourceReviewScope='Original vector boxes and ratings transcribed; independent source, numeric arc, runtime and browser acceptance pending.'))
    rec.update(d['options']);rec['damageDiagram']=dict(status='source-vector-transcribed-awaiting-independent-review',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=total,sourceSha256=sha)
    assert fly==len(craft)
    if ctype=='cargo':
        rec['hangar'].update(cargoFlyers=fly,cargoFlyerProfile='minbari-cargo-flyer',cargoFlyerDamageBoxes=16);rec['scs']['cargoFlyerTracks']=craft;rec['damageDiagram']['cargoFlyerBoxes']=fly*16
    elif ctype=='assault':
        rec['hangar']['assaultShuttles']=fly;rec['assaultShuttleComplement']=dict(id='minbari-assault-flyer',capacity=fly,combatPointsEach=40,damageBoxesEach=16);rec['smallCraftDamageTracks']=dict(ordinaryShuttles=[],assaultShuttles=[t['damageBoxes'] for t in craft]);rec['damageDiagram']['smallCraftBoxes']=fly*16
    else:
        rec['hangar']['flyers']=fly;rec['combatFlyers']=dict(capacity=fly,combatPointsEach=70,thrust=10,defence=[9,7],armour=1,offensiveBonus=4,initiativeBonus=10,damageBoxesEach=16,weapon='Two Light Fusion Cannons',damagePerGun='1d6+4',rangePenaltyPerHex=-2,rateOfFire='1 per turn');rec['scs']['combatFlyerTracks']=craft;rec['damageDiagram']['combatFlyerBoxes']=fly*16
    rec['hitCharts']={};rec['hitLocationOverrides']={}
    for sec,chart in d['charts'].items():
        start=1;rows=[];over={}
        for item in chart.split():
            end,t=item.split(':');end=int(end);rows.append([start,end,t]);start=end+1
            if t=='primary':continue
            if t in [v.replace('-','_') for v in W.values()]:ids=[m['id'] for m in mounts if m['section']==sec and m['weaponId'].replace('-','_')==t]
            elif t=='retro_thrust':ids=[s['id'] for s in systems if s['kind']=='thruster' and s['section']==sec and s['id'].startswith('retro_')]
            elif t=='side_thrust':ids=[s['id'] for s in systems if s['kind']=='thruster' and s['section']==sec and s['id'] in ['port_thrust','starboard_thrust']]
            elif t=='side_structure':ids=[sec+'_structure']
            elif t=='tractor':ids=[s['id'] for s in systems if s['kind']=='tractor' and s['section']==sec]
            elif t in ('cargo','cargo_side'):ids=[s['id'] for s in systems if s['kind']=='cargo' and s['section']==sec]
            elif t=='jump_drive':ids=['jump_aft_centre']
            else:ids=[t]
            assert ids and all(i in [s['id'] for s in systems] for i in ids),(slug,sec,t,ids)
            over[t]=ids
        assert start==21;rec['hitCharts'][sec]=rows;rec['hitLocationOverrides'][sec]=over
    dest=out/'ships'/sid;dest.mkdir(parents=True,exist_ok=True)
    base['artwork'](page,slug,2,sha,dest);base['write_json'](dest/'ship.json',rec);(dest/'source-text.txt').write_text(page.get_text());doc.close()
    return dict(id=sid,sourceSha256=sha,shipBoxes=total,craftBoxes=fly*16,systems=len(systems),weaponMounts=len(mounts),model=rec['modelUrl'],acceptance='pending')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('archive');p.add_argument('output');args=p.parse_args()
    assert fitz.VersionBind=='1.26.7'
    out=pathlib.Path(args.output)
    with zipfile.ZipFile(args.archive) as z:
        results=[prepare(z,c,out) for c in json.loads((ROOT/'minbari-mobile-source.json').read_text())]
    base['write_json'](out/'audit.json',results);print(json.dumps(results,indent=2))
