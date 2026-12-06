"""Generate source-reviewed development bundles from the exact supplied archive.
Requires PyMuPDF 1.26.7. Input archive is never modified. No PDFs are committed.
Run: python scripts/prepare-minbari-existing-batch.py /path/minbari.zip /tmp/batch
"""
import argparse, collections, hashlib, json, math, pathlib, re, zipfile
import xml.etree.ElementTree as ET
import fitz
ROOT=pathlib.Path(__file__).resolve().parent
S={'F':'forward','A':'aft','P':'primary','L':'port','R':'starboard'}
W={'fu':('fusion-cannon','Fusion Cannon'),'ep':('electro-pulse-gun','Electro-Pulse Gun'),'nl':('neutron-laser','Neutron Laser'),'md':('molecular-disruptor','Molecular Disruptor'),'ac':('antimatter-converter','Antimatter Converter')}
AR={'F':(300,60,120,'forward'),'PF':(240,0,120,'portForward'),'SF':(0,120,120,'starboardForward'),'PA':(180,300,120,'portAft'),'SA':(60,180,120,'starboardAft'),'A':(120,240,120,'aft'),'P':(180,0,180,'port'),'S':(0,180,180,'starboard')}
FONTS={'City':'City','BadlocICG':'Badloc ICG','EngraversGothicBT':'Engravers Gothic BT','OmniBlack':'Omni Black','OCR':'OCR-A BT','DateLine':'City'}
NS='{http://www.w3.org/2000/svg}';XL='{http://www.w3.org/1999/xlink}'
ET.register_namespace('',NS[1:-1]);ET.register_namespace('xlink',XL[1:-1])
def write_json(path,value):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n')
def groups(cells):
    remaining=set(cells);result=[]
    while remaining:
        seed=min(remaining,key=lambda r:(r[1],r[0]));remaining.remove(seed);g=[seed];stack=[seed]
        while stack:
            a=stack.pop();matches=[b for b in remaining if ((abs(a[2]-b[0])<.06 or abs(a[0]-b[2])<.06) and min(a[3],b[3])-max(a[1],b[1])>.1) or ((abs(a[3]-b[1])<.06 or abs(a[1]-b[3])<.06) and min(a[2],b[2])-max(a[0],b[0])>.1)]
            for b in matches:remaining.remove(b);g.append(b);stack.append(b)
        result.append(sorted(g,key=lambda r:(r[1],r[0])))
    return result
def cell_groups(page,slug):
    drawings=page.get_drawings()
    g=groups(tuple(round(x,4) for x in d['rect']) for d in drawings if d['type']=='f' and abs(d['rect'].width-6.75)<.02 and abs(d['rect'].height-6.75)<.02)
    if slug=='tigarin':
        g+=groups(tuple(round(x,4) for x in d['rect']) for d in drawings if d['type']=='f' and 6.8<d['rect'].width<7.2 and 6.8<d['rect'].height<7.2)
    return g
def artwork(page,slug,ver,sha,folder):
    folder.mkdir(parents=True,exist_ok=True)
    for static in (True,False):
        root=ET.fromstring(page.get_svg_image(text_as_path=static));assert root.get('viewBox')=='0 0 612 792';root.set('data-source-sha256',sha)
        for e in root.iter():
            e.attrib.pop('style',None)
            if e.text:e.text=e.text.replace('\ufffd',' ')
            if e.get(XL+'href') and not e.get('href'):e.set('href',e.get(XL+'href'))
            if e.tag==NS+'text':
                f=e.get('font-family');assert f in FONTS,('unmapped font',f)
                family='City Medium Italic' if f=='City' and e.get('font-style')=='italic' else FONTS[f]
                e.set('font-family',family);e.set('font-weight','500' if family=='City' else '400');e.set('font-kerning','none');e.set('letter-spacing','0');e.set('word-spacing','0')
        assert static or list(root.iter(NS+'text'))
        name=f'{slug}-v{ver}-schematic.svg' if static else slug+'-live.svg'
        (folder/name).write_bytes(ET.tostring(root,encoding='utf-8',xml_declaration=True))
def original(z,member,sha):
    raw=z.read('Minbari/'+member);assert hashlib.sha256(raw).hexdigest()==sha,member
    doc=fitz.open(stream=raw,filetype='pdf');assert len(doc)==1 and tuple(doc[0].rect)==(0,0,612,792)
    return doc
def prepare(z,c,out):
    slug=c['slug'];o=c['options'];sha=c['sha256'];member=c['member'];doc=original(z,member,sha);page=doc[0];txt=page.get_text();rev=re.search(r'Version[^\n]+',txt)[0];ver=int(re.search(r'Version (\d+)',rev)[1]);id='minbari-'+slug+'-v'+str(ver)+'-2e-'+rev.split('/')[-1].lower();folder=out/'ships'/id
    source=dict(publication=c['name']+' SCS — '+member.split('/')[0],revision=rev,page=1,archiveMember='Minbari/'+member,sha256=sha,classification='official-aog')
    g=cell_groups(page,slug);assert sum(map(len,g))==c['cells'],slug
    used=[];systems=[];mounts=[]
    def track(gs,i):
        gs=[int(n) for n in str(gs).split(',')];used.extend(gs);cells=sorted([r for j in gs for r in g[j]],key=lambda r:(r[1],r[0]));rows=[]
        for r in cells:
            if not rows or abs(r[1]-rows[-1][0][1])>.07:rows.append([])
            rows[-1].append(r)
        cells=[r for row in rows for r in sorted(row,key=lambda r:r[0])]
        return dict(id=i,boxes=len(cells),rows=list(map(len,rows)),damageBoxes=[dict(id=i+':'+str(j+1),rect=r) for j,r in enumerate(cells)])
    for line in c['systems'].split(';'):
        gs,i,section,armour,*r=line.split()
        k='thruster' if i.endswith('_thrust') else 'structure' if i.endswith('_structure') else 'jump-engine' if i.startswith('jump_') else 'sensor' if i=='sensors' else 'tractor' if i.startswith('tractor') else i
        t=track(gs,i);t.update(kind=k,section=S[section],armour=int(armour),verified=True)
        if r and r[0]!='-':t['iconValue']=int(r[0])
        if len(r)>1 and r[1]!='-':t['powerRequired']=int(r[1])
        if len(r)>2:t['thrustSection']=S[r[2]]
        if k=='tractor':t.update(powerRequirement='variable',sourcePowerMark='?')
        systems.append(t)
    for line in c['weapons'].split(';'):
        gs,num,code,section,armour,arc=line.split();num=int(num);wid,label=W[code];i=code+'_'+str(num)
        t=track(gs,i);t.update(kind='weapon',section=S[section],armour=int(armour),verified=True,weaponCardId=wid,mountNumber=num,displayName=f'{label} · Mount {num}');systems.append(t);start,end,coverage,orientation=AR[arc]
        mounts.append(dict(id=i,mountNumber=num,weaponId=wid,section=S[section],armour=int(armour),damageBoxes=t['boxes'],arc=dict(verified=True,start=start,end=end,coverageDegrees=coverage,orientation=orientation,source=f'{source["publication"]}, {rev}, p.1, printed shaded hex-sector beside physical installation; see source notes.')))
    flyers=[track(j,'flyer-'+str(i+1)) for i,j in enumerate(c['flyers'])]
    assert sorted(used)==list(range(len(g))),slug
    cells=[tuple(b['rect']) for t in systems+flyers for b in t['damageBoxes']];assert len(cells)==len(set(cells))==c['cells'];assert all(t['boxes']==16 for t in flyers)
    charts={}
    for line in c['charts'].split(';'):
        section,values=line.split(':');a=1;chart=[]
        for pair in values.split(','):
            end,t=pair.split();end=int(end);chart.append([a,end,t]);a=end+1
        assert a==21;charts[S[section]]=chart
    if 'port' in charts:charts['starboard']=[r[:] for r in charts['port']]
    overrides={}
    for section,rows in charts.items():
        overrides[section]={}
        for _,_,t in rows:
            if t=='primary':continue
            ids=[s['id'] for s in systems if (s['section']==section or t=='primary_structure') and (t==s['id'] or t=='retro_thrust' and s['kind']=='thruster' and section=='forward' or t=='side_thrust' and s['kind']=='thruster' and s.get('thrustSection',s['section']) in ('port','starboard') or t=='side_structure' and s['kind']=='structure' and section in ('port','starboard') or t=='jump_drive' and s['kind']=='jump-engine' or t=='tractor' and s['kind']=='tractor' or s['kind']=='weapon' and s['weaponCardId'].replace('-','_')==t)]
            assert ids,(slug,section,t);overrides[section][t]=ids
    cl,year,cp,ram,jump,init,extra,sensors,engine,acc,pivot,roll,turn,delay,fwd,side,fighters,rate,fly=c['stats'].split()
    turn=tuple(map(int,turn.split('/')));delay=tuple(map(int,delay.split('/')));fwd,side,fighters,rate,fly=map(int,(fwd,side,fighters,rate,fly))
    total=sum(t['boxes'] for t in systems);rat=lambda f:dict(numerator=f[0],denominator=f[1]);table=lambda f:[math.ceil(i*f[0]/f[1]) for i in range(1,13)];counts=collections.Counter(x['weaponId'] for x in mounts)
    ship=dict(schemaVersion=2,id=id,name=c['name'],faction='Minbari',**{'class':{'C':'capital','H':'heavy_combat','M':'medium'}[cl]},dataRevision=1,source=source,serviceYear=int(year),combatPoints=int(cp),rammingFactor=int(ram),jumpDelay=None if jump=='-' else int(jump),initiativeBonus=int(init),extraPower=int(extra),sensorStrength=int(sensors),engineEfficiency=dict(power=int(engine),thrust=1),accelerationCost=int(acc),pivotCost=[int(pivot)]*2,rollCost=[int(roll)]*2,turnCost=table(turn),turnDelay=table(delay),turnCostRatio=rat(turn),turnDelayRatio=rat(delay),defence=dict(forward=fwd,aft=fwd,port=side,starboard=side),agile=False,graviticDrive=True,shuttles=0,hangarRate=rate,hangar=dict(fighters=fighters,shuttles=0,flyers=fly),combatFlyers=dict(capacity=fly,combatPointsEach=70,thrust=10,defence=[9,7],armour=1,offensiveBonus=4,initiativeBonus=10,damageBoxesEach=16,weapon='Two Light Fusion Cannons',damagePerGun='1d6+4',rangePenaltyPerHex=-2,rateOfFire='1 per turn'),fighterComplement=[],weapons=[dict(id=k,mounts=v) for k,v in counts.items()],weaponMounts=mounts,scs=dict(sections=['forward','port','starboard','aft','primary'] if cl=='C' else ['forward','aft','primary'],systems=systems,source=source,combatFlyerTracks=flyers),hitCharts=charts,hitLocationOverrides=overrides,damageDiagram=dict(status='source-vector-geometry-reviewed',verifiedIndividualBoxes=True,verifiedArmour=True,totalBoxes=total,sourceSha256=sha,combatFlyerBoxes=fly*16),scsImage=f'/images/{slug}-v{ver}-schematic.svg',modelDeferred=True,selectable=False,automaticCombatReady=False,specialNotes=['Gravitic Drive System',*o.get('notes',[])],verification=dict(sourceReviewed=False,readyForCombat=False,sourceReviewScope='Original printed cells, ratings, hit charts and firing arcs transcribed; independent source, browser and gameplay review pending.'))
    if int(extra)<0:ship['powerShortage']=-int(extra)
    if c['parent']:ship.update(variantOf=c['parent'],deployment=c['deployment'])
    if o.get('unique'):ship['uniqueVessel']=True
    if o.get('limit'):ship['limitedDeploymentPercent']=o['limit']
    if o.get('atmospheric'):ship['atmosphericCapable']=True
    if o.get('reuse'):
        ship.pop('modelDeferred');ship.update(reuseModel=True,modelUrl='/models/ships/minbari-'+o['reuse']+'-textured.glb.gz',modelFormat='glb-gzip',modelConfig=dict(mapSize=20 if cl=='H' else 22,mapRotation=[0,0,0],previewSize=28,previewRotation=[0,0,0]));ship['specialNotes'].append('Prepared parent-family model reuse; exact model appearance and tactical acceptance require review.')
    artwork(page,slug,ver,sha,folder);write_json(folder/'ship.json',ship);(folder/'source-text.txt').write_text(txt);doc.close()
    return dict(id=id,systems=len(systems),physicalBoxes=total,flyerBoxes=fly*16,mounts=len(mounts),weapons=dict(counts),sourceSha256=sha,model='parent reuse' if o.get('reuse') else 'deferred')
def tishat(z,out):
    member='Ships of the Fleet/minbari tishat medium fighter.pdf';sha='46aae29b83d1ebffb1518de53cb2ccc49fbdbc109539578d434799e7d8acc034';doc=original(z,member,sha);p=doc[0];folder=out/'fighter-imports'/'tishat'
    cells=[d['rect'] for d in p.get_drawings() if d['type']=='f' and abs(d['rect'].width-9)<.02 and abs(d['rect'].height-9)<.02];assert len(cells)==528
    f=dict(id='minbari-tishat-v2-2e-sf',name='Tishat Medium Fighter',faction='Minbari',**{'class':'medium fighter'},serviceYear=1880,fighterCount=6,flightsPerPrintedSheet=8,combatPoints=85,fullFlightCombatPoints=510,rammingFactor=21,structureBoxes=9,jinkingLimit=8,freeThrust=14,initiativeBonus=19,offensiveBonus=6,defence=dict(forward=6,aft=6,port=7,starboard=7),turnCostDivisor=3,turnDelay=0,accelerationCost=1,decelerationCost=1,pivotCost=1,rollCost=1,armour=dict(forward=3,aft=3,port=3,starboard=3),weapon=dict(id='light-fusion-cannon',guns=2,linked=True,firingArc='standard-fighter-forward'),flightLevelCombat=[dict(relative=a,fraction=b) for a,b in [('5 or more above','0'),('3–4 above','1/6'),('1–2 above','1/3'),('0–2 below','1/2'),('3–4 below','2/3'),('5–6 below','5/6'),('7 or more below','all')]],specialRules=dict(graviticDrive=True,jammer=True),source=dict(publication='Agents of Gaming, Ships of the Fleet',revision='Version 2: 2E/SF',reference='Minbari/'+member+', page 1',sha256=sha),scsImage='/images/tishat-v2-schematic.svg',selectable=False)
    artwork(p,'tishat',2,sha,folder);write_json(folder/'fighter.json',f);(folder/'source-text.txt').write_text(p.get_text());doc.close()
    return dict(id=f['id'],structurePerFighter=9,printedFlightCount=8,sourceSha256=sha,model='deferred')
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('archive');ap.add_argument('output');args=ap.parse_args();assert fitz.VersionBind=='1.26.7';out=pathlib.Path(args.output)
    with zipfile.ZipFile(args.archive) as z:
        results=[prepare(z,c,out) for c in json.loads((ROOT/'minbari-existing-batch.json').read_text())];results.append(tishat(z,out))
    write_json(out/'audit.json',results);print(json.dumps(results,indent=2))
