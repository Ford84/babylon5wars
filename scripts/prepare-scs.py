"""Prepare reviewable, non-executable SCS drafts from original vector PDFs.

Use the actual registered hulls and weapon catalogue as reference evidence.
Never write ship.json, a source-review receipt, or activation data.
"""
import argparse
from collections import defaultdict
from fractions import Fraction
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import re
import sys
import fitz


def sibling(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), Path(__file__).with_name(name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


audit = sibling('audit-scs')
converter = sibling('import-scs')
components = sibling('scs-components')
weapon_arcs = sibling('scs-arcs')
sections = sibling('scs-sections')
refits = sibling('scs-refits')
fighters = sibling('scs-fighters')


def lines(page):
    return [{'text': ''.join(s['text'] for s in line['spans']).strip(),
             'rect': [round(v, 3) for v in line['bbox']]}
            for b in page.get_text('dict')['blocks'] for line in b.get('lines', [])
            if line.get('spans')]


def chart_candidates(items):
    """Join split columns by baseline; require exact d20 coverage, no guessed rolls."""
    headings = [x for x in items if re.fullmatch(r'(FORWARD|AFT|PRIMARY|SIDE|PORT|STARBOARD) HITS', x['text'], re.I)]
    result = {}
    for h in headings:
        x, y, _, bottom = h['rect']
        stop = min((o['rect'][1] for o in headings if o['rect'][1] > y + 3 and abs(o['rect'][0] - x) < 20), default=y+140)
        ranges = []
        for t in items:
            a,b,c,d = t['rect']
            if not (y+3 < b < stop and x-3 <= a <= x+36):
                continue
            m = re.fullmatch(r'(\d+)(?:\s*-\s*(\d+))?:\s*(.*?)', t['text'])
            if not m:
                continue
            lo, hi, label = int(m[1]), int(m[2] or m[1]), m[3]
            evidence = [t]
            if not label:
                labels = [o for o in items if o is not t and c-1 <= o['rect'][0] <= x+110 and abs(o['rect'][1]-b) <= 1.5
                          and not re.match(r'^\d+(?:\s*-\s*\d+)?:', o['text']) and o['text']]
                if len(labels) != 1:
                    continue
                label = labels[0]['text']; evidence += labels
            ranges.append((b, [lo, hi, label], evidence))
        ranges.sort(key=lambda r:r[0])
        rows = [r[1] for r in ranges]
        # Stop after the first complete chart; unrelated blocks below are not rows.
        prefix = []
        for row in rows:
            if row[0] != (prefix[-1][1]+1 if prefix else 1) or not row[0] <= row[1] <= 20:
                break
            prefix.append(row)
            if row[1] == 20:
                break
        key = h['text'].split()[0].lower()
        if prefix and prefix[-1][1] == 20 and key not in result:
            result[key] = {'rows':prefix, 'method':'positioned-text', 'evidence':[r[2] for r in ranges[:len(prefix)]]}
        else:
            result[key] = {'rows':prefix, 'method':'incomplete-or-ambiguous', 'evidence':[r[2] for r in ranges]}
    return result


def fields_from_page(page, items, source_text=None):
    text = page.get_text() if source_text is None else source_text
    fields = audit.extract(text)
    # Reconcile aliases together; never retain a value from a conflicting refit.
    specs = [
        ('rammingFactor', r'Ramming (?:Value|Factor):\s*(\d+)', int),
        ('extraPower', r'(?:Extra Power|Extra Deficit|Power Shortage):\s*([+-]?\d+)', int),
        ('initiativeBonus', r'Initiative Bonus:\s*([+-]?\d+)', int),
        ('initiativeBonus', r'Initiative Penalty:\s*(-\d+|0)', int),
        ('class', r'Class:\s*(Medium Ship|Med Combat Vsl|Medium Combat Vessel)', lambda _: 'medium'),
        ('defence.forward', r'Fwd/Aft Def(?:ense)?:\s*(\d+)(?:\s*\(\d+\))?', int),
        ('defence.port', r'Stb/Port Def(?:ense)?:\s*(\d+)(?:\s*\(\d+\))?', int),
        ('shieldedDefence.forward', r'Fwd/Aft Def(?:ense)?:\s*\d+\s*\((\d+)\)', int),
        ('shieldedDefence.port', r'Stb/Port Def(?:ense)?:\s*\d+\s*\((\d+)\)', int),
    ]
    candidates = defaultdict(list)
    for key, pattern, parse in specs:
        for t in items:
            if m := re.fullmatch(pattern, t['text'], re.I):
                candidates[key].append((parse(m[1]), t))
        # Some PDFs split a label and value into separate positioned spans.
        # The text extractor can still recover their complete printed line.
        for raw in text.splitlines():
            raw = ' '.join(raw.split())
            if m := re.fullmatch(pattern, raw, re.I):
                candidates[key].append((parse(m[1]), {'text': raw}))
    for key, found in candidates.items():
        values = {v for v, _ in found}
        if key in fields:
            values.add(fields[key]['value'])
        if len(values) != 1:
            fields.pop(key, None)
            continue
        value, t = found[0]
        fields[key] = {'value': value, 'printed': t['text']}
        if 'rect' in t:
            fields[key]['rect'] = t['rect']
    for src,dst in [('defence.forward','defence.aft'),('defence.port','defence.starboard'),
                    ('shieldedDefence.forward','shieldedDefence.aft'),('shieldedDefence.port','shieldedDefence.starboard')]:
        if src in fields:
            fields[dst] = dict(fields[src])
        else:
            fields.pop(dst, None)
    for key,label in [('turnCost','Turn Cost'),('turnDelay','Turn Delay')]:
        found=[]
        for t in items:
            m=re.fullmatch(label+r':\s*(\d+(?:\s*/\s*\d+)?)\s*(?:x\s*)?Speed',t['text'],re.I)
            if m:
                try: found.append((Fraction(m[1].replace(' ','')),t))
                except ZeroDivisionError: pass
        if found and len({v for v,t in found})==1:
            ratio,t=found[0]
            fields[key+'Ratio']={'value':{'numerator':ratio.numerator,'denominator':ratio.denominator},'printed':t['text'],'rect':t['rect']}
    return fields


def groups(squares):
    """Connected edge-adjacent equal-size vector cells, not assumed system ownership."""
    buckets=defaultdict(list)
    for i,r in enumerate(squares):
        buckets[(math.floor(r[0]/12),math.floor(r[1]/12))].append(i)
    parent=list(range(len(squares)))
    def root(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]];i=parent[i]
        return i
    for i,(x,y,X,Y) in enumerate(squares):
        a,b=math.floor(x/12),math.floor(y/12)
        for da in (-1,0,1):
            for db in (-1,0,1):
                for j in buckets.get((a+da,b+db),[]):
                    if j>=i: continue
                    u,v,U,V=squares[j]
                    if abs((X-x)-(U-u))>.2 or abs((Y-y)-(V-v))>.2: continue
                    horizontal=abs(y-v)<=.25 and (abs(X-u)<=.25 or abs(U-x)<=.25)
                    vertical=abs(x-u)<=.25 and (abs(Y-v)<=.25 or abs(V-y)<=.25)
                    if horizontal or vertical: parent[root(i)]=root(j)
    result=defaultdict(list)
    for i,r in enumerate(squares):result[root(i)].append(list(r))
    return sorted((sorted(rs,key=lambda r:(round(r[1],1),r[0])) for rs in result.values()),key=lambda rs:(rs[0][1],rs[0][0]))


def bounds(rs):
    return [min(r[0] for r in rs),min(r[1] for r in rs),max(r[2] for r in rs),max(r[3] for r in rs)]


def footprint(rs):
    x,y,_,_=bounds(rs); w=rs[0][2]-rs[0][0]; h=rs[0][3]-rs[0][1]
    if w<=0 or h<=0: return ()
    return tuple(sorted((round((r[0]-x)/w,1),round((r[1]-y)/h,1),round((r[2]-r[0])/w,1),round((r[3]-r[1])/h,1)) for r in rs))


def outline_signature(drawings, rs):
    """Translation-relative nearby vector primitives; only evidence, not a classifier verdict."""
    x,y,X,Y=bounds(rs); scale=rs[0][2]-rs[0][0]
    if scale<=0:return set()
    sig=set()
    for d in drawings:
        r=d['rect']
        if not (x-2.5*scale<=r.x0 and y-4*scale<=r.y0 and r.x1<=X+2.5*scale and r.y1<=Y+4*scale):continue
        # Ignore cell squares themselves. Keep outline geometry and path types.
        if abs(r.width-scale)<.2 and abs(r.height-scale)<.2:continue
        if r.width<.3 and r.height<.3:continue
        sig.add((tuple(sorted(i[0] for i in d['items'])),*(round(v,1) for v in ((r.x0-x)/scale,(r.y0-y)/scale,(r.x1-x)/scale,(r.y1-y)/scale)),bool(d.get('fill'))))
    return sig


def build_templates(page, profiles):
    squares=audit.rectangles(page); drawings=page.get_drawings(); out=[]
    for h in profiles:
        for s in h.get('scs',{}).get('systems',[]):
            if s.get('verified') is not True:continue
            rs=[b['rect'] for b in s.get('damageBoxes',[]) if len(b.get('rect',[]))==4]
            if not rs or any(not any(max(abs(a-b) for a,b in zip(r,q))<=.35 for q in squares) for r in rs):continue
            out.append({'hull':h['id'],'system':s['id'],'kind':s['kind'],'weaponId':s.get('weaponCardId'),
                        'shape':footprint(rs),'outline':outline_signature(drawings,rs)})
    return out


def classify(rs, drawings, templates):
    shape=footprint(rs); sig=outline_signature(drawings,rs); ranked=[]
    for t in templates:
        if shape!=t['shape']:continue
        union=sig|t['outline']
        similarity=round(len(sig&t['outline'])/len(union),3) if union else 0
        ranked.append({'hull':t['hull'],'system':t['system'],'kind':t['kind'],'weaponId':t['weaponId'],'outlineSimilarity':similarity})
    return sorted(ranked,key=lambda t:(-t['outlineSimilarity'],t['hull'],t['system']))[:8]


def arc_candidates(drawings):
    """Recognise dark vector wedges; quantise only near exact 30-degree lanes."""
    out=[]
    def angle(center,p):return math.degrees(math.atan2(p.x-center.x,center.y-p.y))%360
    for g in drawings:
        it=g['items'];f=g.get('fill');r=g['rect']
        if not f or max(f)>.25 or not (4<r.width<30 and 4<r.height<30):continue
        if len(it)<3 or it[0][0]!='l' or it[-1][0]!='l' or any(t[0]!='c' for t in it[1:-1]):continue
        center=it[0][1]
        if center.distance_to(it[-1][2])>.25:continue
        a,b=angle(center,it[0][2]),angle(center,it[-1][1])
        if min(abs(a-round(a/30)*30),360-abs(a-round(a/30)*30))>2 or abs(b-round(b/30)*30)>2:continue
        a,b=round(a/30)*30%360,round(b/30)*30%360
        mid=angle(center,it[1][-1]);span=(b-a)%360
        if (mid-a)%360>span+2:a,b=b,a;span=(b-a)%360
        if span not in (60,90,120,150,180,210,240,270,300):continue
        out.append({'center':[round(center.x,3),round(center.y,3)],'start':a,'end':b,'coverageDegrees':span,'verified':False})
    return out


def weapon_matches(cards, catalog):
    result=[]
    aliases={'lt particle beam':'light particle beam','lt particle cannon':'light particle cannon','hvy plasma cannon':'heavy plasma cannon','med plasma cannon':'medium plasma cannon','lt plasma cannon':'light plasma cannon','std particle beam':'standard particle beam'}
    def norm(s):
        n=audit.card_name(s);return aliases.get(n,n)
    for card in cards:
        matches=[w for w in catalog if norm(w['name'])==norm(card['name'])]
        match=matches[0] if len(matches)==1 else None
        diffs=[{'field':k,'printed':v,'registered':match.get(k)} for k,v in card['fields'].items() if match and k in match and v!=match[k]]
        result.append({'printed':card,'registeredId':match['id'] if match else None,'differences':diffs,'status':'review-difference' if diffs else 'candidate' if match else 'unresolved'})
    return result


def prepare(paths, output, profiles, catalog, font_map=None, fighter_profiles=()):
    output=Path(output)
    output.mkdir(parents=True,exist_ok=False)
    known=defaultdict(list)
    for h in profiles:
        sha=h.get('source',{}).get('sha256')
        if sha:known[sha].append(h)
    known_fighters=defaultdict(list)
    for fighter in fighter_profiles:
        source=fighter.get('source',{})
        if source.get('sha256') and isinstance(source.get('page'),int):known_fighters[(source['sha256'],source['page'])].append(fighter)
    docs=[];known_docs=[];seen=set();templates=[];legend_templates=defaultdict(set)
    weapon_names={components.normal_name(w['name']) for w in catalog if w.get('name')}
    summary={'registered':[], 'drafts':[], 'errors':[], 'duplicates':[], 'layoutReview':[], 'registeredComponentAudit':[], 'registeredWeaponAudit':[], 'registeredSectionAudit':[], 'historicalRefitReview':[], 'historicalRecipePlans':[], 'fighterDrafts':[], 'registeredFighterAudit':[]}
    def prepare_fighter(page,folder,name,digest):
        page_number=page.number+1
        target=folder/('fighter-page-'+str(page_number))
        target.mkdir()
        evidence=fighters.analyse(page,audit.rectangles(page))
        registered=known_fighters[(digest,page_number)]
        report={'status':'unreviewed-fighter-draft','source':{'sha256':digest,'archiveMember':name.split(':',1)[-1],'page':page_number},
                'layout':{'rect':list(page.rect),'rotation':page.rotation},
                'selectable':False,'automaticCombatReady':False,
                'registeredIds':[h['id'] for h in registered],
                'fighterEvidence':evidence,
                'reviewRequired':['Confirm craft identity, cost basis, class and rules; verify damage tracks and status cells, all directional armour, weapon cards, hex masks and special notes against the source. No automatic fighter registration.']}
        (target/'fighter-draft.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
        (target/'draft-schematic.svg').write_text(page.get_svg_image(text_as_path=True),encoding='utf8')
        for track in evidence['fighterTracks']:
            for cell in track['damageCells']:page.draw_rect(fitz.Rect(cell),color=(0,.55,0),width=.5,overlay=True)
            for key in ('dropoutCell','destroyedCell'):page.draw_rect(fitz.Rect(track[key]),color=(.8,.3,0),width=.5,overlay=True)
        for a in evidence['fighterArcDiagrams']:page.draw_rect(fitz.Rect(a['rect']),color=(0,.25,.8),width=.8,overlay=True)
        page.get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(target/'review-overlay.png')
        if registered:summary['registeredFighterAudit'].append({'file':name,'sha256':digest,'page':page_number,'comparisons':fighters.compare(evidence,registered)})
        summary['fighterDrafts'].append({'file':name,'sha256':digest,'page':page_number,'directory':digest+'/'+target.name,
            'tracks':len(evidence['fighterTracks']),'printedFlights':len(evidence['printedFlights']),
            'fields':len(evidence['fieldEvidence']),'armourValues':sum(len(a['values']) for a in evidence['armourCandidates']),
            'weaponCards':len(evidence['weaponCardCandidates']),'arcDiagrams':len(evidence['fighterArcDiagrams']),
            'structureBoxCounts':evidence['structureBoxCounts'],'registeredIds':report['registeredIds']})
    # A two-pass archive process enables reference matching regardless of archive order.
    for name,data in audit.documents(paths):
        digest=hashlib.sha256(data).hexdigest()
        if digest in seen:
            summary['duplicates'].append({'file':name,'sha256':digest});continue
        seen.add(digest)
        try:
            with fitz.open(stream=data,filetype='pdf') as doc:
                fighter_pages=[p.number for p in doc if fighters.classify(p)]
                if len(doc)==1 and fighter_pages and tuple(doc[0].rect)==(0,0,612,792) and not doc[0].rotation:
                    folder=output/digest;folder.mkdir()
                    (folder/'source.pdf').write_bytes(data)
                    prepare_fighter(doc[0],folder,name,digest)
                    continue
                if len(doc)!=1 or tuple(doc[0].rect)!=(0,0,612,792) or doc[0].rotation:
                    # Preserve the untouched source and page evidence. A layout
                    # exception is not a corrupt PDF or permission to invent geometry.
                    folder=output/digest
                    folder.mkdir()
                    (folder/'source.pdf').write_bytes(data)
                    pages=[]
                    for index,page in enumerate(doc,1):
                        items=lines(page)
                        if page.number in fighter_pages:
                            prepare_fighter(page,folder,name,digest)
                        pages.append({'page':index,'rect':list(page.rect),'rotation':page.rotation,
                                      'positionedText':items,'fieldEvidence':{} if page.number in fighter_pages else fields_from_page(page,items),
                                      'fighterDraft':('fighter-page-'+str(index)+'/fighter-draft.json') if page.number in fighter_pages else None,
                                      'registeredIds':[h['id'] for h in known[digest] if h.get('source',{}).get('page')==index]})
                    report={'status':'layout-review','file':name,'sha256':digest,'pages':pages,
                            'reason':'Multi-page or non-standard SCS layout; original-page coordinate review required'}
                    (folder/'layout-review.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
                    summary['layoutReview'].append({'file':name,'sha256':digest,'directory':digest,'pages':len(pages),
                                                    'reason':report['reason']})
                    continue
                page=doc[0]
                weapon_names.update(components.normal_name(c['name']) for c in audit.printed_cards(page.get_text()) if re.search(r'[A-Za-z]',c['name']))
                for key,labels in components.legend_templates(lines(page),page.get_drawings(),weapon_names).items():
                    legend_templates[key].update(labels)
                if digest in known:
                    known_docs.append((name,digest,data))
                    templates.extend(build_templates(doc[0],[h for h in known[digest] if h.get('source',{}).get('page',1)==1 and h.get('selectable') and h.get('automaticCombatReady')]))
                    summary['registered'].append({'file':name,'sha256':digest,'ids':[h['id'] for h in known[digest]]});continue
                docs.append((name,digest,data))
        except Exception as e:summary['errors'].append({'file':name,'reason':str(e)})
    # Reconcile source names after inventory, independent of archive member order.
    for key,labels in legend_templates.items():
        legend_templates[key]={(('weapon' if k=='unclassified' and n in weapon_names else k),n) for k,n in labels}
    def identify(items,drawings,cells):
        found,remaining=components.component_candidates(drawings,cells,items,legend_templates,weapon_names)
        structures,remaining=components.structure_candidates(drawings,items,groups(remaining))
        shuttles,remaining=components.shuttle_track_candidates(drawings,items,remaining)
        found+=structures
        for component,values in zip(found,components.component_values(drawings,items,found)):
            component['numericEvidence']=values
        return found,remaining,shuttles
    def historical_evidence(page,items,drawings,cells,cards):
        report=refits.analyse(page,drawings,cells)
        report['baseIsolationComplete']=all(p['bounded'] for p in report['panels'])
        for panel in report['panels']:
            if not panel['bounded']:
                panel['reviewRequired']=['Unbounded alternate diagram: isolate geometry manually']
                continue
            ps=[t for t in items if refits.inside(t['rect'],panel['rect'])]
            pd=[d for d in drawings if refits.inside(d['rect'],panel['rect'])]
            candidates,residual=components.component_candidates(pd,panel['alternateCells'],ps,legend_templates,weapon_names)
            mounts,arcs=weapon_arcs.weapon_mount_candidates(pd,ps,candidates,components.numeric_symbols(pd,ps),cards,components.normal_name)
            panel.update({'componentCandidates':candidates,'unresolvedCells':residual,'weaponMountCandidates':mounts,'arcCandidates':arcs,
                          'reviewRequired':['Reconcile replacements, printed cells, weapon cards, power, arcs and hit charts with the base configuration']})
        return report
    def refit_counts(report):
        return {'panels':len(report['panels']),'datedPanels':sum(p['year'] is not None for p in report['panels']),
                'unboundedPanels':sum(not p['bounded'] for p in report['panels']),
                'ratingTables':len(report['ratingTables']),'ratingValues':sum(len(r['valuesByYear']) for t in report['ratingTables'] for r in t['rows']),
                'conditionalServiceNotes':len(report['conditionalServiceNotes']),'markedCells':len(report['markedCells']),
                'alternateCells':sum(len(p['alternateCells']) for p in report['panels'])}
    for name,digest,data in known_docs:
        try:
            with fitz.open(stream=data,filetype='pdf') as doc:
                page=doc[0];items=lines(page);drawings=page.get_drawings();cells=audit.rectangles(page)
                cards=weapon_matches(audit.printed_cards(page.get_text()),catalog)
                history=historical_evidence(page,items,drawings,cells,cards)
                if history['reviewRequired']:
                    folder=output/digest;folder.mkdir()
                    (folder/'source.pdf').write_bytes(data)
                    (folder/'refit-review.json').write_text(json.dumps({'status':'refit-review','file':name,'sha256':digest,'registeredIds':[h['id'] for h in known[digest]],'historicalRefitEvidence':history},indent=2)+'\n',encoding='utf8')
                    summary['historicalRefitReview'].append({'file':name,'sha256':digest,'directory':digest,'registeredIds':[h['id'] for h in known[digest]],**refit_counts(history)})

                    # Existing source families can now produce geometry-backed
                    # recipe proposals during normal preparation, without applying.
                    family_records=known[digest]
                    parent_ids=sorted({h['historicalRefitOf'] for h in family_records if h.get('historicalRefitOf')})
                    proposals=[]
                    for parent in parent_ids:
                        bases=[h for h in family_records if h['id']==parent]
                        variants=[h for h in family_records if h.get('historicalRefitOf')==parent]
                        try:
                            if len(bases)!=1: raise ValueError('Original base record not uniquely available')
                            proposals.append(refits.plan_historical(page,cells,bases[0],variants,digest,history))
                        except (ValueError, KeyError, TypeError) as e:
                            proposals.append({'status':'review-required','baseId':parent,'registrationAllowed':False,'reason':str(e)})
                    if proposals:
                        (folder/'refit-plan.json').write_text(json.dumps({'sourceSha256':digest,'registrationAllowed':False,'families':proposals},indent=2)+'\n',encoding='utf8')
                        summary['historicalRecipePlans'].append({'file':name,'directory':digest,'families':len(proposals),'configurations':sum(len(p.get('configurations',[])) for p in proposals),'reviewErrors':[p['reason'] for p in proposals if 'reason' in p]})
                items,drawings,cells=refits.exclude_alternates(history,items,drawings,cells)
                found,_,_=identify(items,drawings,cells)
                mounts,_=weapon_arcs.weapon_mount_candidates(drawings,items,found,components.numeric_symbols(drawings,items),cards,components.normal_name)
                charts=sections.complete_charts(items,chart_candidates(items),refits.base_text(page,history))
                section_report=sections.assign_sections(found,charts,items,drawings)
                summary['registeredSectionAudit'].append({'file':name,'sha256':digest,'comparisons':sections.compare_sections(found,section_report,known[digest])})
                summary['registeredWeaponAudit'].append({'file':name,'sha256':digest,'comparisons':weapon_arcs.compare_mounts(mounts,known[digest])})
                summary['registeredComponentAudit'].append({'file':name,'sha256':digest,'comparisons':components.compare_components(found,known[digest],catalog)})
        except Exception as e:summary['errors'].append({'file':name,'reason':'Component audit: '+str(e)})
    # Index templates by grid footprint; avoid scanning the full library for every group.
    by_shape=defaultdict(list)
    for t in templates:by_shape[t['shape']].append(t)
    for name,digest,data in docs:
        folder=output/digest
        try:
            folder.mkdir()
            (folder/'source.pdf').write_bytes(data)
            with fitz.open(stream=data,filetype='pdf') as doc:
                page=doc[0];all_items=lines(page);drawings=page.get_drawings();cells=audit.rectangles(page)
                cards=weapon_matches(audit.printed_cards(page.get_text()),catalog)
                history=historical_evidence(page,all_items,drawings,cells,cards)
                items,drawings,cells=refits.exclude_alternates(history,all_items,drawings,cells)
                source_text=refits.base_text(page,history)
                fields=fields_from_page(page,items,source_text)
                # An unbounded panel can contain alternative values; do not promote
                # these into the base draft even when a parser found a value.
                if not history['baseIsolationComplete']:
                    for k in ('combatPoints','serviceYear'):fields.pop(k,None)
                charts=sections.complete_charts(items,chart_candidates(items),source_text)
                gs=[]
                identified,remaining,shuttle_tracks=identify(items,drawings,cells)
                section_report=sections.assign_sections(identified,charts,items,drawings)
                def cell_key(cells):return tuple(sorted(tuple(cell) for cell in cells))
                section_by_cells={cell_key(c['cells']):e for c,e in zip(identified,section_report['components'])}
                entries=[(c['cells'],c) for c in identified]+[(rs,None) for rs in remaining]
                entries.sort(key=lambda pair:(bounds(pair[0])[1],bounds(pair[0])[0]))
                for i,(rs,component) in enumerate(entries,1):
                    x,y,X,Y=bounds(rs)
                    nearby=[t for t in items if x-18<=t['rect'][0]<=X+18 and y-30<=t['rect'][1]<=Y+30 and len(t['text'])<=24]
                    refs=classify(rs,drawings,by_shape.get(footprint(rs),[]))
                    section=section_by_cells.get(cell_key(rs)) if component else None
                    if section is not None:section['candidateId']='grid-'+str(i)
                    gs.append({'candidateId':'grid-'+str(i),'rect':bounds(rs),'cells':rs,'nearbyText':nearby,'sectionIdentification':section,
                               'referenceMatches':refs,'verified':False,
                               'componentIdentification':{k:v for k,v in component.items() if k!='cells'} if component else None})
                section_ids={e['componentIndex']:e['candidateId'] for e in section_report['components']}
                for link in section_report['hitLocationCandidates']:
                    link['candidateIds']=[section_ids[i] for i in link['componentIndices']]
                    link['candidateIdsBySection']={k:[section_ids[i] for i in indices] for k,indices in link.get('componentIndicesBySection',{}).items()}
                    link['unresolvedCandidateIds']=[section_ids[i] for i in link.get('unresolvedComponentIndices',[])]
                # Retain the legacy geometric candidates separately; only seven-hex
                # source symbols participate in physical mount assignment.
                legacy_arcs=arc_candidates(drawings)
                # Keep all source text/coordinates, including notes, refits and unusual labels.
                refit=[t for t in all_items if re.search(r'\b(refit|replace|upgrade|shaded|hatched|variant|limited deployment|unique|unreliable|rare|uncommon)\b',t['text'],re.I)]
                mounts,arcs=weapon_arcs.weapon_mount_candidates(drawings,items,identified,components.numeric_symbols(drawings,items),cards,components.normal_name)
                for mount in mounts:
                    e=section_by_cells.get(cell_key(mount['cells']))
                    mount['sectionCandidate']=e['sectionCandidate'] if e else None
                    mount['componentCandidateId']=e['candidateId'] if e else None
                    if mount['sectionCandidate'] is None:mount['reviewRequired'].append('sectionCandidate')
                partial={'schemaVersion':2,'selectable':False,'automaticCombatReady':False}
                for key,e in fields.items():
                    obj=partial
                    parts=key.split('.')
                    for part in parts[:-1]:obj=obj.setdefault(part,{})
                    obj[parts[-1]]=e['value']
                revision=next((t['text'] for t in items if re.match(r'^Version\s',t['text'],re.I)),None)
                partial['source']={'sha256':digest,'page':1,'archiveMember':name.split(':',1)[-1],**({'revision':revision} if revision else {})}
                review=['Identity, publication and revision','System group ownership, section, armour, power and ratings','Weapon mount numbering, card power, counts and arc assignments (including shared/full-circle arcs)','Complete chart labels and runtime mappings','Small-craft tracks and independent hangars','All special notes, deployment and historical refits','Unextracted or conflicting statistics','Static/editable artwork alignment and independent source comparison']
                if not items:review.append('No readable vector text; inspect original manually')
                if history['reviewRequired']:review.append('Separate every historical configuration; verify cumulative refits, marked cells, service periods and alternate diagrams before generating any ship bundle')
                draft={'status':'unreviewed-draft','record':partial,'fieldEvidence':fields,'printedHitCharts':charts,'structuralSectionEvidence':section_report,'weaponCardCandidates':cards,'systemCandidates':gs,'smallCraftTrackCandidates':shuttle_tracks,'arcCandidates':arcs,'legacyArcCandidates':legacy_arcs,'weaponMountCandidates':mounts,'historicalRefitEvidence':history,'refitAndRuleEvidence':refit,'positionedText':all_items,'reviewRequired':review}
                # Overlay is for reviewing candidate groups, not asserting their ownership.
                for g in gs:
                    box=fitz.Rect(g['rect']);page.draw_rect(box,color=(0,.55,0),width=.5,overlay=True)
                    identification=g['componentIdentification']
                    section=g['sectionIdentification']
                    label=g['candidateId']+(' '+identification['kind'] if identification else ' unresolved')
                    if identification:
                        numeric=identification['numericEvidence']['values']
                        label+=' '+(section['sectionCandidate'] or 'section?') if section else ' section?'
                        label+=' '+ ' '.join({'armour':'A','powerRequired':'P','iconValue':'R'}[k]+':'+str(v['value']) for k,v in numeric.items())
                    page.insert_text((box.x0,max(5,box.y0-2)),label,fontsize=5,color=(0,.4,0),overlay=True)
                for mount in mounts:
                    arc=mount['arcCandidate'];box=fitz.Rect(mount['rect'])
                    label='#'+str(mount['mountNumber'] or '?')
                    if arc:label+=' '+str(arc['start'])+'-'+str(arc['end'])+' ('+str(arc['coverageDegrees'])+')'
                    page.insert_text((box.x0,min(page.rect.y1-3,box.y1+6)),label,fontsize=5,color=(0,.25,.8),overlay=True)
                    if arc:page.draw_rect(fitz.Rect(arc['rect']),color=(0,.25,.8),width=.5,overlay=True)
                for panel in history['panels']:
                    if panel['bounded']:
                        page.draw_rect(fitz.Rect(panel['rect']),color=(.7,0,.7),width=1,overlay=True)
                for mark in history['markedCells']:
                    page.draw_rect(fitz.Rect(mark['rect']),color=(.8,.35,0),width=.7,overlay=True)
                page.get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(folder/'review-overlay.png')
            try:
                svg,report=converter.convert_bytes(data,font_map)
                (folder/'draft-live.svg').write_bytes(svg)
                with fitz.open(stream=data,filetype='pdf') as doc:(folder/'draft-schematic.svg').write_text(doc[0].get_svg_image(text_as_path=True),encoding='utf8')
                draft['conversion']=report
            except Exception as e:draft['conversion']={'status':'review','reason':str(e)}
            (folder/'ship-draft.json').write_text(json.dumps(draft,indent=2)+'\n',encoding='utf8')
            if history['reviewRequired']:
                summary['historicalRefitReview'].append({'file':name,'sha256':digest,'directory':digest,'registeredIds':[],**refit_counts(history)})
            summary['drafts'].append({'file':name,'sha256':digest,'directory':digest,'fields':len(fields),'groups':len(gs),
                'groupsWithReferenceCandidates':sum(bool(g['referenceMatches']) for g in gs),'identifiedComponents':len(identified),'identifiedCells':sum(len(c['cells']) for c in identified),'numericCandidates':{k:sum(k in c['numericEvidence']['values'] for c in identified) for k in ('armour','powerRequired','iconValue')},'unresolvedNumericFields':sum(len(c['numericEvidence']['unresolved']) for c in identified),'unresolvedGroups':len(remaining),'smallCraftTracks':len(shuttle_tracks),'smallCraftCells':sum(len(t['cells']) for t in shuttle_tracks),'arcs':len(arcs),'weaponMounts':len(mounts),'numberedMounts':sum(m['mountNumber'] is not None for m in mounts),'assignedArcs':sum(m['arcCandidate'] is not None for m in mounts),'matchedWeaponCards':sum(m['weaponCardCandidate'] is not None for m in mounts),'completeMountCandidates':sum(not m['reviewRequired'] for m in mounts),
                'completeCharts':sum(sections.chart_complete(c) for c in charts.values()),'assignedSections':sum(e['sectionCandidate'] is not None for e in section_report['components']),'unresolvedSections':sum(e['sectionCandidate'] is None for e in section_report['components']),'linkedHitRows':sum(e['status']=='candidate' for e in section_report['hitLocationCandidates']),'redirectHitRows':sum(e['status']=='redirect-review' for e in section_report['hitLocationCandidates']),'weaponCards':len(cards),'refitOrRuleLines':len(refit),'conversion':draft['conversion'].get('status','converted')})
        except Exception as e:summary['errors'].append({'file':name,'reason':str(e)})
    summary.update({'referenceTemplates':len(templates),'legendSignatures':len(legend_templates),'status':'drafts-only','nextStep':'Resolve draft and layout review items, complete ship.json and source review, then use the unchanged reviewed-bundle importer.'})
    (output/'preparation-report.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf8')
    return summary


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('sources',nargs='+');p.add_argument('--output',required=True);p.add_argument('--font-map')
    a=p.parse_args();data=json.load(sys.stdin)
    report=prepare(a.sources,a.output,data['profiles'],data['weapons'],json.loads(Path(a.font_map).read_text()) if a.font_map else None,data.get('fighters',[]))
    print(json.dumps({**report,'drafts':len(report['drafts']),'registered':len(report['registered']),'duplicates':len(report['duplicates'])},indent=2))
    return 1 if report['errors'] else 0


if __name__=='__main__':sys.exit(main())
