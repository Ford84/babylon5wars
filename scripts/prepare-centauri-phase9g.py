#!/usr/bin/env python3
"""Reconstruct exact WCR stationary SCS records. No registry mutations or approval receipts."""
import argparse, collections, copy, hashlib, importlib.util, json, math, pathlib, subprocess, zipfile
import xml.etree.ElementTree as ET
import fitz
from fontTools.ttLib import TTFont
ROOT=pathlib.Path(__file__).resolve().parents[1]
N='{http://www.w3.org/2000/svg}'

def require(ok,msg):
    if not ok:raise ValueError(msg)

def digest(data):return hashlib.sha256(data).hexdigest()

def groups(page):
    cells=[]
    for d in page.get_drawings():
        for it in d['items']:
            if it[0] not in ('qu','re'):continue
            q=it[1] if it[0]=='qu' else fitz.Quad(it[1].tl,it[1].tr,it[1].bl,it[1].br)
            pts=[q.ul,q.ur,q.lr,q.ll]; lengths=[abs(pts[i]-pts[(i+1)%4]) for i in range(4)]
            if not any(all(abs(l-size)<.06 for l in lengths) for size in (6.75,13.5)):continue
            poly=[[round(p.x,4),round(p.y,4)] for p in pts];center=[sum(p[i] for p in poly)/4 for i in (0,1)]
            if any(max(abs(center[i]-c['center'][i]) for i in (0,1))<.025 for c in cells):continue
            cells.append(dict(rect=[round(x,4) for x in q.rect],poly=poly,center=center,mega=lengths[0]>10))
    cells.sort(key=lambda c:(c['rect'][1],c['rect'][0]));out=[]
    def adjacent(a,b):
        if any(abs(a['center'][i]-b['center'][i])>21 for i in (0,1)):return False
        for i in range(4):
            p,q=a['poly'][i],a['poly'][(i+1)%4];vx,vy=q[0]-p[0],q[1]-p[1];l=math.hypot(vx,vy);ux,uy=vx/l,vy/l
            for j in range(4):
                r,s=b['poly'][j],b['poly'][(j+1)%4]
                if max(abs((t[0]-p[0])*uy-(t[1]-p[1])*ux) for t in (r,s))>.05:continue
                ts=sorted((t[0]-p[0])*ux+(t[1]-p[1])*uy for t in (r,s))
                if min(l,ts[1])-max(0,ts[0])>.1:return True
        return False
    while cells:
        group=[cells.pop(0)]
        for a in group:
            matches=[b for b in cells if adjacent(a,b)]
            for b in matches:cells.remove(b);group.append(b)
        out.append(sorted(group,key=lambda c:(c['rect'][1],c['rect'][0])))
    return out


def arc_evidence(page, arc):
    d=next(d for d in page.get_drawings() if d['seqno']==arc['sourcePathSequence']);items=d['items'];require(d['fill'] is not None,'Missing shaded source wedge')
    a,b=arc['start'],arc['end']; width=arc['coverageDegrees']
    if width==360:
        require(all(it[0]=='c' for it in items) and abs(d['rect'].width-d['rect'].height)<.1,'Not circular source arc');raw=[]
    else:
        require(items[0][0]=='l' and items[-1][0]=='l','No wedge edges');centre=items[0][1];require(abs(items[-1][-1]-centre)<.1,'Unclosed wedge')
        def bearing(p):return math.degrees(math.atan2(p.x-centre.x,centre.y-p.y))%360
        def distance(x,y):return abs((x-y+180)%360-180)
        raw=[bearing(items[0][2]),bearing(items[-1][1])];require((distance(a,raw[0])<9 and distance(b,raw[1])<9) or (distance(a,raw[1])<9 and distance(b,raw[0])<9),'Source arc mismatch')
        for it in items[1:-1]:
            require(it[0]=='c','Unexpected wedge path');mid=it[1]*.125+it[2]*.375+it[3]*.375+it[4]*.125;require((bearing(mid)-a)%360<width+1,'Wrong shaded arc interior')
    return {**arc,'rawEndpointBearings':[round(v,4) for v in raw],'verified':True}


def mechanic(id,description,source,printed=None):
    return dict(id=id,kind='mechanic',description=description,sourceReference=source,**({'printedData':printed} if printed is not None else {}))


def make_record(h, g, page):
    osat=h['class']=='osat';worthus=h['id'].startswith('centauri-worthus');is_b=h['id'].startswith('centauri-legion-b');offset=(95, -132 if is_b else 150) if osat else (0,0)
    ref=h['name']+' original WCR Version 2: 2E/WCR p1; Compendium PDF '+('p127; Kitchen Sink §9.8 pp171–172' if osat else 'pp115–117; Kitchen Sink §9.4 pp159–161')
    systems=[];mounts=[];owned=set();mega_ids={};polygons={};arcs={}
    for sys in h['systems']:
        idx=sys['sourceGroup'];require(idx not in owned,'Duplicate source group');owned.add(idx);cells=g[idx-1];require(len(cells)==sys['boxes'] and sum(c['mega'] for c in cells)==sys.get('megaboxes',0),'Source cell/megabox group mismatch: '+sys['id'])
        dx,dy=offset; sid=sys['id'];track=[];ys=[];rows=[]
        for j,c in enumerate(cells):
            r=[round(c['rect'][0]+dx,4),round(c['rect'][1]+dy,4),round(c['rect'][2]+dx,4),round(c['rect'][3]+dy,4)]
            if not ys or abs(r[1]-ys[-1])>.04:ys.append(r[1]);rows.append(1)
            else:rows[-1]+=1
            bid=f'{sid}:{j+1}';track.append(dict(id=bid,rect=r))
            if c['mega']:mega_ids.setdefault(sid,[]).append(bid)
            # Preserve the true oriented corners for the 45-degree cells. Draft-only for Worthus.
            if not any(abs(c['rect'][2]-c['rect'][0]-v)<.06 and abs(c['rect'][3]-c['rect'][1]-v)<.06 for v in (6.75,13.5)):polygons[bid]=[[round(x+dx,4),round(y+dy,4)] for x,y in c['poly']]
        record=dict(id=sid,kind=sys['kind'],section=sys['section'],armour=sys['armour'],verified=True,boxes=len(cells),rows=rows,damageBoxes=track)
        for k in ('iconValue','transferRate'):
            if k in sys:record[k]=sys[k]
        if sys['kind']=='sensor':record.update(sensorStrength=sys['iconValue'],powerRequired=sys['power'])
        if sys.get('adjacentSections'):record['sourceGroups']=[{'adjacentSections':sys['adjacentSections'],'sourceGroup':idx}]
        if sys['kind']=='weapon':
            a=arc_evidence(page,sys['arc']);arcs[sid]=a
            record.update(weaponCardId=sys['weaponId'],mountNumber=sys['mountNumber'])
            mounts.append(dict(id=sid,mountNumber=sys['mountNumber'],weaponId=sys['weaponId'],section=sys['section'],armour=sys['armour'],damageBoxes=len(cells),arc=dict(start=a['start'],end=a['end'],coverageDegrees=a['coverageDegrees'],verified=True,source=ref+'; filled path '+str(a['sourcePathSequence'])+'; raw bearings '+str(a['rawEndpointBearings']))))
        systems.append(record)
    shuttles=[]
    if not osat:
        for i in range(4):
            require(i+1 not in owned and len(g[i])==9,'Missing shuttle track');owned.add(i+1);shuttles.append([dict(id=f'shuttle_{i+1}:{j+1}',rect=c['rect']) for j,c in enumerate(g[i])])
        require(len(owned)==len(g),'Unassigned base source cells')
    else:
        require(len(g)==30 and sum(map(len,g))==212,'Satellite four-diagram partition')
        # Independently compare the right-hand copy with the chosen left-hand diagram.
        for i in owned:
            other=g[i];left=g[i-1];require(len(left)==len(other),'Duplicate satellite count mismatch')
            def normalized(cells):
                x=min(c['rect'][0] for c in cells);y=min(c['rect'][1] for c in cells)
                return sorted(tuple(round(v-(x if n%2==0 else y),2) for n,v in enumerate(c['rect'])) for c in cells)
            require(normalized(left)==normalized(other),'Duplicate satellite shape mismatch')
    def match(s,token):return token==s['kind'] or token==s.get('weaponCardId') or token=='laser' and s.get('weaponCardId') in ('tactical-laser','imperial-laser')
    charts={};overrides={}
    for section,chart in h['hitCharts'].items():
        charts[section]=[];overrides[section]={}
        for lo,hi,t in chart:
            token={'structure':('primary_structure' if section=='primary' else 'section_structure'),'sensor':'sensors'}.get(t,t.replace('-','_'))
            charts[section].append([lo,hi,token])
            if t=='primary':continue
            ids=[s['id'] for s in systems if match(s,t) and (s['section']==section or (worthus and section in next(x for x in h['systems'] if x['id']==s['id']).get('adjacentSections',[])))];require(ids,'Unmapped chart token '+section+' '+t);overrides[section][token]=ids
    counts=collections.Counter(m['weaponId'] for m in mounts);require(sum(s['boxes'] for s in systems)==h['shipBoxes'],'Hull count mismatch')
    mechanics=[mechanic('stationary-platform','Printed movement and engine efficiency N/A; zero movement and 1:1 engine ratio are non-operative schema adapters.',ref,{'adapterOnly':True,'engineEfficiency':None,'initiativeBonus':12 if osat else None})]
    hangar={'fighters':h['fighters'],'shuttles':h['shuttles']};rate=0
    if osat:
        mechanics.extend([mechanic('osat-pivot','Pivot without thrust; more than half damage restricts to one facing per turn.',ref,{'pivotSystem':'pivot_thruster','thrustRating':None,'boxes':4}),mechanic('osat-control','No C&C on the source; unmanned satellite using shared planetary/open-space command.',ref)])
    else:
        bays=[]
        for s in h['systems']:
            if s['kind']!='hangar':continue
            bays.append(dict(systemId=s['id'],section=s['section'],capacity=s['boxes'],launchRate=s['iconValue'],fighters=s['fighters'],shuttles=s['shuttles'],**({'allowedFighterClass':s['allowedFighterClass']} if 'allowedFighterClass' in s else {})));rate+=s['iconValue']
        hangar.update(shuttleThrust=3,shuttleArmour=0,shuttleDamageBoxes=9,shuttleDefence=[10,11],bays=bays)
        if not worthus:hangar['allowedFighterClass']='light fighter'
        sections={k:{'arcStart':v['start'],'arcEnd':v['end'],'armour':6 if worthus and k=='primary' else 5 if worthus else 4} for k,v in h['sectionArcs'].items() if k in h['physicalSections']}
        mechanics.extend([mechanic('base-section-arcs','Printed facing section arcs.',ref,{'sections':sections}),mechanic('base-megabox-damage','Ten damage points for each printed megabox.',ref,{'physicalBoxes':h['shipBoxes'],'damagePoints':h['damagePoints'],'megaboxValue':10,'megaboxIdsBySystem':mega_ids}),mechanic('base-reactor-network','Independent section reactors with pooling while connected.',ref,{'reactors':[s['id'] for s in systems if s['kind']=='reactor']}),mechanic('base-stability-rotation','Scenario-selected rotation; stable stationary base.',ref),mechanic('multiple-sensor-arrays','Two independent source sensor arrays.',ref)])
        if worthus:mechanics.append(mechanic('worthus-shared-sections','Printed angled systems are hit from either adjacent physical section and lost only if both are lost; Shared reactor routing uses a separate symmetric implementation convention; source polygons retained.',ref,{'attachedSectionsBySystem':{s['id']:s['adjacentSections'] for s in h['systems'] if 'adjacentSections' in s},'sourcePolygons':polygons,'implementationPowerPolicy':'worthus-symmetric-shared-reactors-v1'}))
    source={**h['source'],'classification':'official-aog'};id=h['id']
    result=dict(schemaVersion=2,id=id,name=h['name'],faction=h['faction'],**{'class':h['class']},dataRevision=1,source=source,serviceYear=h['serviceYear'],combatPoints=h['combatPoints'],rammingFactor=h['rammingFactor'],jumpDelay=None,initiativeBonus=h['initiativeBonus'],extraPower=0,sensorStrength=h['sensorStrength'],engineEfficiency={'power':1,'thrust':1},accelerationCost=0,pivotCost=None,rollCost=None,turnCost=[0]*12,turnDelay=[0]*12,defence=h['defence'],shuttles=h['shuttles'],hangarRate=rate,hangar=hangar,fighterComplement=[],weapons=[dict(id=w,mounts=n) for w,n in sorted(counts.items())],weaponMounts=sorted(mounts,key=lambda m:m['mountNumber']),hitCharts=charts,hitLocationOverrides=overrides,scs={'sections':list(dict.fromkeys(s['section'] for s in systems)),'systems':systems},damageDiagram={'status':'source-vector-partition-draft','verifiedIndividualBoxes':True,'verifiedArmour':True,'totalBoxes':h['shipBoxes'],'sourceSha256':source['sha256']},sourceMechanics=mechanics,scsImage='/images/'+id+'-v1-schematic.svg',modelDeferred=True,selectable=False,automaticCombatReady=False,specialNotes=['Source printed stationary movement N/A; schema adapters only.']+(['No C&C: unmanned. One unit per record; printed (4) represents two copies of each variant, not a mandatory four-unit purchase.'] if osat else ['Megaboxes count exactly ten damage points.']+([h['specialSectionNote']] if worthus else [])))
    if osat:result['unmanned']=True
    else:result['smallCraftDamageTracks']={'ordinaryShuttles':shuttles};result['damageDiagram']['smallCraftBoxes']=len(shuttles)*9
    return result,dict(sourceSha256=source['sha256'],groups=g,groupOwnership=sorted(owned),arcEvidence=arcs,rotatedPolygons=polygons,diagramOffset=list(offset))


def add_rect(parent,r,fill='white'):
    ET.SubElement(parent,N+'rect',dict(x=str(r[0]),y=str(r[1]),width=str(r[2]-r[0]),height=str(r[3]-r[1]),fill=fill))


def add_text(parent, text, family, size, x,y, colour, fontpath):
    f=TTFont(fontpath);cm=f.getBestCmap();units=f['head'].unitsPerEm;pos=[]
    for ch in text:pos.append(x);x+=f['hmtx'].metrics[cm[ord(ch)]][0]/units*size
    f.close();t=ET.SubElement(parent,N+'text',{'font-family':family,'font-size':str(size),'font-weight':'500' if family=='City' else '400','fill':colour,'{http://www.w3.org/XML/1998/namespace}space':'preserve'}); ET.SubElement(t,N+'tspan',{'x':' '.join(str(round(v,5)) for v in pos),'y':str(y)}).text=text


def art(pdf,record,ev):
    spec=importlib.util.spec_from_file_location('scs',ROOT/'scripts/import-scs.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    live,report=m.convert_bytes(pdf);root=ET.fromstring(live);fonts=ROOT/'public/fonts'
    if record['class']=='osat':
        original=root
        # Remove replaced source spans rather than leaving covered text or descender remnants.
        for parent in list(original.iter()):
            for t in list(parent):
                if t.tag!=N+'text':continue
                for span in list(t):
                    if span.tag!=N+'tspan':continue
                    y=span.get('y');x=float(span.get('x','0').split()[0]);v=span.text or ''
                    if y=='-732.5' and 218<=x<=490 or y=='-682.25' and 215<=x<315 or y=='-616.0625' and 'Imperial/Tactical Laser' in v:t.remove(span)
                if not len(t):parent.remove(t)
        root=ET.Element(N+'svg',{'width':'612','height':'792','viewBox':'0 0 612 792'});defs=ET.SubElement(root,N+'defs');add_rect(root,[0,0,612,792]);b=record['id'].startswith('centauri-legion-b')
        def layer(name,rects,dx=0,dy=0):
            cp=ET.SubElement(defs,N+'clipPath',id=name,clipPathUnits='userSpaceOnUse')
            for r in rects:add_rect(cp,r)
            outer=ET.SubElement(root,N+'g',transform=f'translate({dx} {dy})');g=ET.SubElement(outer,N+'g',{'clip-path':'url(#'+name+')'})
            for child in original:
                clone=copy.deepcopy(child)
                for element in clone.iter():
                    if element.get('id'):element.set('id',name+'-'+element.get('id'))
                    for key in ('{http://www.w3.org/1999/xlink}href','href'):
                        if (element.get(key) or '').startswith('#'):element.set(key,'#'+name+'-'+element.get(key)[1:])
                g.append(clone)
        # Header, sensor data, primary table, weapons panel and icon/footer remain at original origins.
        layer('original-common',[[0,0,612,236],[500,236,612,260],[0,665,112,792],[417,755,612,792]])
        # Preserve only the first diagram of each variant; translated at the exact offset also used by the damage record.
        r=[120,510,300,739] if b else [120,236,300,476];layer('selected-diagram',[r],*ev['diagramOffset'])
        # Replace the original four-unit sheet title and paired points with this individual configuration.
        add_rect(root,[216,38,496,66],'#231f20');add_text(root,'Centauri Legion-'+('B' if b else 'A')+' Orbital Satellite','Badloc ICG',21,219,59.5,'#ffffff',fonts/'Badloc ICG.ttf')
        add_text(root,'Point Value: '+str(record['combatPoints']),'City',9,216,109.75,'#231f20',fonts/'city-medium.ttf')
        add_text(root,'Imperial Laser' if b else 'Tactical Laser','City',6.75,41.625,175.9375,'#231f20',fonts/'city-medium.ttf')
        if b:add_text(root,'LEGION-B','Engravers Gothic BT',13,280.3955,621.8791,'#231f20',fonts/'EngraversGothic BT Regular.ttf')
        # Unused alternative weapon data stays blank within its original table row.
        add_rect(root,[508.9,138.2,597.3,195.6] if b else [508.9,80.5,597.3,137.4])
        live=ET.tostring(root,encoding='utf-8',xml_declaration=True)
    # Italic note on the Worthus is source-specific, restore using the actual font.
    if record['id'].startswith('centauri-worthus'):
        m.OUTLINE_FONTS['City Medium Italic']=('City MediumItalic.ttf','CityMediumItalic')
        root=ET.fromstring(live)
        for t in root.iter(N+'text'):
            if t.get('font-family')=='City Medium Italic':t.attrib.pop('font-style',None)
        live=ET.tostring(root,encoding='utf-8',xml_declaration=True)
    static,outline=m.outline_positioned_text(live,fonts)
    return live,static,dict(sourceSha256=record['source']['sha256'],liveSha256=digest(live),staticSha256=digest(static),outline=outline,review='pending-render')


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('archive',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args();a.output.mkdir(exist_ok=False,parents=True)
    profiles=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {CENTAURI_STAGE6_CANDIDATES as h} from './shared/centauri-stage6-source.mjs';console.log(JSON.stringify(h))"],cwd=ROOT,text=True))
    with zipfile.ZipFile(a.archive) as z:
        for h in profiles:
            pdf=z.read(h['source']['archiveMember']);require(digest(pdf)==h['source']['sha256'],'Source hash mismatch')
            with fitz.open(stream=pdf,filetype='pdf') as d:
                page=d[0];require(len(d)==1 and tuple(page.rect)==(0,0,612,792),'Source geometry mismatch');g=groups(page)
                rec,ev=make_record(h,g,page);live,static,ar=art(pdf,rec,ev);dest=a.output/rec['id'];dest.mkdir();(dest/'source.pdf').write_bytes(pdf);(dest/'ship.json').write_text(json.dumps(rec,indent=2)+'\n');(dest/'source-geometry.json').write_text(json.dumps(ev,separators=(',',':'))+'\n');(dest/'artwork-report.json').write_text(json.dumps(ar,indent=2)+'\n');(dest/(rec['id']+'-live.svg')).write_bytes(live);(dest/(rec['id']+'-v1-schematic.svg')).write_bytes(static);print(rec['id'],rec['damageDiagram']['totalBoxes'],len(rec['weaponMounts']),len(ev['rotatedPolygons']))
if __name__=='__main__':main()
