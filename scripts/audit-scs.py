"""Read-only PDF/ZIP source audit. No prepared expected-data files required."""
import argparse
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path
import fitz


def documents(paths):
    for path in map(Path, paths):
        if path.is_dir():
            yield from documents(sorted(p for p in path.rglob('*') if p.is_file() and p.suffix.lower() in ('.pdf', '.zip')))
        elif path.suffix.lower() == '.zip':
            with zipfile.ZipFile(path) as z:
                for n in sorted(z.namelist()):
                    if n.lower().endswith('.pdf') and not any(p.startswith(('.', '__MACOSX')) for p in n.split('/')):
                        yield f'{path.name}:{n}', z.read(n)
        elif path.suffix.lower() == '.pdf':
            yield str(path), path.read_bytes()
        else:
            raise ValueError(f'Expected PDF, ZIP or directory: {path}')


def extract(text):
    """Only unambiguous labelled, complete printed values. Retain evidence lines."""
    lines = [' '.join(s.split()) for s in text.splitlines() if s.strip()]
    fields = {}
    def field(key, pattern, parse=int):
        matches = [(parse(m.group(1)), line) for line in lines if (m := re.fullmatch(pattern, line, re.I))]
        if matches and all(v == matches[0][0] for v, _ in matches):
            fields[key] = {'value': matches[0][0], 'printed': matches[0][1]}
    for key, label in [('serviceYear','In Service'), ('combatPoints','Point Value'), ('rammingFactor','Ramming Factor'), ('initiativeBonus','Initiative Bonus'), ('extraPower','(?:Extra Power|Power Shortage)')]:
        field(key, label + r':\s*([+-]?\d+)')
    field('jumpDelay', r'Jump Delay:\s*(\d+)\s*Turns?')
    field('jumpDelay', r'Jump Delay:\s*(N/A|None)', lambda _: None)
    field('accelerationCost', r'Accel/Decel Cost:\s*(\d+)\s*Thrust')
    for key, label in [('pivotCost','Pivot Cost'), ('rollCost','Roll Cost')]:
        field(key,label+r':\s*(\d+\s*\+\s*\d+)\s*Thrust',lambda s:[int(x) for x in s.split('+')])
        field(key,label+r':\s*(N/A|None)',lambda _:None)
    field('class',r'Class:\s*(Capital Ship|Hvy Combat Vsl|Heavy Combat Vessel|Med Combat Vsl|Medium Combat Vessel|Lt Combat Vsl|Light Combat Vessel)',lambda s: {'capital ship':'capital','hvy combat vsl':'heavy_combat','heavy combat vessel':'heavy_combat','med combat vsl':'medium','medium combat vessel':'medium','lt combat vsl':'light_combat','light combat vessel':'light_combat'}[s.lower()])
    field('engineEfficiency',r'Engine Efficiency:\s*(\d+\s*/\s*\d+)',lambda s:dict(zip(('power','thrust'),map(int,s.split('/')))))
    for key,label in [('defence.forward','Fwd/Aft Defense'),('defence.aft','Fwd/Aft Defense'),('defence.port','Stb/Port Defense'),('defence.starboard','Stb/Port Defense')]:
        field(key,label+r':\s*(\d+)(?:\s*\(\d+\))?')
    for key,label in [('shieldedDefence.forward','Fwd/Aft Defense'),('shieldedDefence.aft','Fwd/Aft Defense'),('shieldedDefence.port','Stb/Port Defense'),('shieldedDefence.starboard','Stb/Port Defense')]:
        field(key,label+r':\s*\d+\s*\((\d+)\)')
    for key,label in [('turnCost','Turn Cost'),('turnDelay','Turn Delay')]:
        field(key,label+r' (\d+(?: \d+){11})',lambda s:list(map(int,s.split())))
    field('hangar.fighters',r'(\d+) Fighters')
    field('hangar.shuttles',r'(\d+) Shuttles?(?::.*)?')
    field('hangar.flyers',r'(\d+) Flyers')
    # A separately printed total is safe; never infer an omitted complement as zero.
    field('sensorStrength',r'(?:Sensor Strength|Sensor Rating):\s*(\d+)')
    return fields


def printed_charts(text):
    charts = {}
    for match in re.finditer(r"(?im)^\s*(FORWARD|AFT|PRIMARY|SIDE|PORT|STARBOARD) HITS\s*$", text):
        rows = []
        for line in text[match.end():].splitlines():
            if not line.strip():
                continue
            m = re.fullmatch(r"\s*(\d+)(?:\s*-\s*(\d+))?:\s*(.+?)\s*", line)
            if not m:
                break
            lo, hi, label = m.groups(); rows.append([int(lo), int(hi or lo), label])
        if rows and [i for lo,hi,_ in rows for i in range(lo,hi+1)] == list(range(1,21)):
            charts[match.group(1).lower()] = rows
    return charts


def printed_cards(text):
    lines = [' '.join(s.split()) for s in text.splitlines() if s.strip()]
    cards = []
    for i in range(1,len(lines)):
        if not re.fullmatch(r'Class: [A-Za-z]+',lines[i]) or ':' in lines[i-1]:
            continue
        card = {'name':lines[i-1], 'fields':{'class':lines[i].split(': ',1)[1]}, 'printed':[lines[i-1],lines[i]]}
        for line in lines[i+1:i+20]:
            if not re.match(r'^(?:Modes?|Damage|Effect|Range Penalty|Fire Control|Intercept Rating|Rate of Fire|Maximum Range|Maximum Pulses|Grouping Range|Special|Note):',line):
                break
            card['printed'].append(line); key, val = line.split(':',1); val=val.strip()
            if key=='Damage' and re.fullmatch(r'\d+d\d+(?:[+-]\d+)?',val,re.I): card['fields']['damage']=val.lower()
            if key=='Fire Control' and (m:=re.fullmatch(r'([+-]?\d+|--|n/a)\s*/\s*([+-]?\d+|--|n/a)\s*/\s*([+-]?\d+|--|n/a)',val,re.I)):
                card['fields']['fireControl']=[None if x.lower() in ('--','n/a') else int(x) for x in m.groups()]
            if key=='Intercept Rating' and re.fullmatch(r'[+-]?\d+|n/a',val,re.I): card['fields']['intercept']=None if val.lower()=='n/a' else int(val)
            if key=='Range Penalty' and (m:=re.fullmatch(r'([+-]?\d+) per (?:(\d+)(?: hex(?:es)?)?|hex)',val,re.I)):
                card['fields'].update(rangePenaltyPerHex=int(m[1]),rangeHexesPerStep=int(m[2] or 1))
            if key=='Rate of Fire' and (m:=re.fullmatch(r'1 per (?:(\d+) )?turns?',val,re.I)): card['fields']['armingTurns']=int(m[1] or 1)
        if len(card['fields'])>1: cards.append(card)
    return cards


def card_name(name):
    aliases={'ep gun':'electro pulse gun','neutron laser impr':'improved neutron laser','std particle beam':'standard particle beam','med plasma cannon':'medium plasma cannon','lt fusion cannon':'light fusion cannon'}
    n=' '.join(re.sub(r'[^a-z0-9]+',' ',name.lower()).split())
    return aliases.get(n,n)


def compare_cards(record,cards):
    out=[]
    for w in record.get('weapons',[]):
        matches=[c for c in cards if card_name(c['name'])==card_name(w.get('name',''))]
        if len(matches)!=1:
            out.append({'weapon':w['id'],'status':'review','reason':'No unique readable card with matching printed name'});continue
        c=matches[0]
        for key,expected in c['fields'].items():
            if key=='armingTurns' and key not in w:
                status='review'
            elif key not in w: status='missing-runtime'
            else: status='match' if w[key]==expected else 'difference'
            out.append({'weapon':w['id'],'field':key,'status':status,'value':expected,'runtime':w.get(key),'printed':c['printed']})
    # Cards not associated with a known installed weapon may be additional weapons,
    # shield cards or ambiguous names; preserve the printed evidence for review.
    names={card_name(w.get('name','')) for w in record.get('weapons',[])}
    for card in cards:
        if card_name(card['name']) not in names: out.append({'weapon':card['name'],'status':'review','printed':card['printed'],'reason':'Printed card not associated with an installed weapon'})
    return out


def rectangles(page):
    """Independently recover axis-aligned square vector cells; not icon ownership."""
    result = set()
    for drawing in page.get_drawings():
        for item in drawing['items']:
            if item[0] == 're':
                r = item[1]
            elif item[0] == 'qu':
                q = item[1]
                r = q.rect
                corners={(round(v.x,2),round(v.y,2)) for v in (q.ul,q.ur,q.ll,q.lr)}
                if len(corners)!=4 or len({x for x,y in corners})!=2 or len({y for x,y in corners})!=2:
                    continue
            else:
                continue
            if 3 <= r.width <= 12 and abs(r.width-r.height) <= .2:
                result.add(tuple(round(v,3) for v in r))
    return sorted(result)


def value_at(record, key):
    for part in key.split('.'):
        if not isinstance(record, dict) or part not in record:
            return None, False
        record = record[part]
    return record, True


def chart_label(label):
    aliases = {'primary hit':'primary','forward struct':'forward structure','aft struct':'aft structure','primary struct':'primary structure','port struct':'port structure','starboard struct':'starboard structure','port stb struct':'side structure','port stb thrust':'side thrust','port strb thrust':'side thrust','jump engine':'jump drive','c c':'command','sensor':'sensors'}
    n=card_name(label)
    return aliases.get(n,n)


def compare(record, fields, squares, coordinate_ok, text):
    results = []
    for key, evidence in fields.items():
        actual, present = value_at(record,key)
        results.append({'field':key,'status':'match' if present and actual==evidence['value'] else 'difference' if present else 'missing-runtime','runtime':actual,**evidence})
    # Unreadable/unsupported source fields cannot become passes.
    for key in ('class','serviceYear','combatPoints','rammingFactor','jumpDelay','initiativeBonus','extraPower','sensorStrength','engineEfficiency','accelerationCost','pivotCost','rollCost','turnCost','turnDelay','defence.forward','defence.aft','defence.port','defence.starboard','hangar.fighters','hangar.shuttles','hangar.flyers'):
        _, present = value_at(record,key)
        if present and key not in fields:
            results.append({'field':key,'status':'review','reason':'No unambiguous labelled value extracted'})
    boxes=[(s['id'],b['id'],b['rect']) for s in record.get('scs',{}).get('systems',[]) for b in s.get('damageBoxes',[]) if len(b.get('rect',[]))==4]
    if coordinate_ok and squares and boxes:
        used=set(); unmatched=[]
        for system, bid, rect in boxes:
            candidates=[i for i,r in enumerate(squares) if i not in used and max(abs(a-b) for a,b in zip(r,rect))<=.35]
            if len(candidates)==1: used.add(candidates[0])
            else: unmatched.append({'system':system,'box':bid,'rect':rect})
        geometry={'status':'partial' if unmatched else 'positions-match','runtimeBoxes':len(boxes),'matchedPositions':len(used),'unmatched':unmatched,'unassignedSourceSquares':len(squares)-len(used)}
    else:
        geometry={'status':'review','reason':'No comparable vector cells or coordinate system','runtimeBoxes':len(boxes)}
    charts=printed_charts(text); chart_results=[]
    for key,rows in charts.items():
        runtime=record.get('hitCharts',{}).get(key)
        if runtime is None:
            chart_results.append({'section':key,'status':'review','printed':rows});continue
        # Source and runtime may combine equivalent adjacent intervals differently.
        # Compare every roll, including normalized labels, rather than row count.
        actual={i:chart_label(label) for lo,hi,label in runtime for i in range(lo,hi+1)}
        expected={i:chart_label(label) for lo,hi,label in rows for i in range(lo,hi+1)}
        labels=[{'roll':i,'printed':expected[i],'runtime':actual.get(i),'status':'match' if expected[i]==actual.get(i) else 'review'} for i in range(1,21)]
        same_ranges=[r[:2] for r in runtime]==[r[:2] for r in rows]
        same_labels=actual==expected
        chart_results.append({'section':key,'status':'ranges-match' if same_ranges or same_labels else 'difference','printed':rows,'runtime':runtime,'labels':labels})
    for key in record.get('hitCharts',{}):
        if key not in charts: chart_results.append({'section':key,'status':'review','reason':'No complete printed chart extracted'})
    return {'fields':results,'geometry':geometry,'weaponCards':compare_cards(record,printed_cards(text)),'hitCharts':chart_results,'reviewRequired':['sensor icon if unlabelled','weapon card details and mount ownership/counts','system ratings, armour and damage-cell ownership','hit-location labels and ranges','firing arcs','special rules and notes','unassigned or non-vector damage cells']}


def audit(paths, records):
    by_hash={}
    for r in records:
        source=r.get('source') or {}
        if source.get('sha256'):
            by_hash.setdefault(source['sha256'].lower(),[]).append(r)
    pages=[]; errors=[]; seen=set(); docs=0
    for name,data in documents(paths):
        docs+=1; digest=hashlib.sha256(data).hexdigest()
        try:
            with fitz.open(stream=data,filetype='pdf') as doc:
                for i,page in enumerate(doc,1):
                    text=page.get_text(); fields=extract(text)
                    matches=[r for r in by_hash.get(digest,[]) if r['source'].get('page')==i or (len(doc)==1 and r['source'].get('page') is None)]
                    if not matches:
                        pages.append({'file':name,'sha256':digest,'page':i,'status':'unmatched','fields':fields,'revision':next((s.strip() for s in text.splitlines() if re.match(r'^Version\s',s,re.I)),None),'textReadable':bool(text.strip()),'candidateRecords':[r['id'] for r in records if (r.get('source') or {}).get('archiveMember') and (name.split(':',1)[-1].lower().endswith((r['source']['archiveMember']).lower()))],'weaponCards':printed_cards(text),'hitCharts':printed_charts(text)})
                        continue
                    squares=rectangles(page); ok=tuple(page.rect)==(0,0,612,792) and page.rotation==0
                    for r in matches:
                        seen.add(r['id']); pages.append({'file':name,'sha256':digest,'page':i,'id':r['id'],'status':'compared',**compare(r,fields,squares,ok,text)})
        except Exception as e:
            errors.append({'file':name,'error':str(e)})
    compared=[p for p in pages if p['status']=='compared']
    return {'documents':docs,'pages':len({(p['file'],p['page']) for p in pages}),'comparedRecords':len(seen),'comparisonRows':len(compared),'fieldCounts':{s:sum(f['status']==s for p in compared for f in p['fields']) for s in ('match','difference','missing-runtime','review')},'weaponCounts':{s:sum(f['status']==s for p in compared for f in p['weaponCards']) for s in ('match','difference','missing-runtime','review')},'chartDifferences':sum(c['status']=='difference' for p in compared for c in p['hitCharts']),'unmatchedPages':sum(p['status']=='unmatched' for p in pages),'recordsWithoutSource':[{'id':r['id'],'reason':'No exact PDF/page match' if (r.get('source') or {}).get('sha256') else 'No original PDF digest recorded'} for r in records if r['id'] not in seen],'errors':errors,'results':pages}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources',nargs='+'); parser.add_argument('--strict',action='store_true',help='Exit nonzero for confirmed discrepancies or unreadable sources')
    args=parser.parse_args(); records=json.load(sys.stdin)
    report=audit(args.sources,records); print(json.dumps(report,indent=2))
    if not report['documents']:
        return 1
    if args.strict and (report['errors'] or report['fieldCounts']['difference'] or report['fieldCounts']['missing-runtime'] or report['weaponCounts']['difference'] or report['weaponCounts']['missing-runtime'] or report['chartDifferences']):
        return 1
    return 0


if __name__=='__main__':
    sys.exit(main())
