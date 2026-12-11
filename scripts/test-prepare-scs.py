"""Test bulk source preparation and fail-closed draft separation."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import subprocess
import unittest
import zipfile
import fitz

spec=importlib.util.spec_from_file_location('prepare_scs',Path(__file__).with_name('prepare-scs.py'))
prep=importlib.util.module_from_spec(spec);spec.loader.exec_module(prep)

class PreparationTests(unittest.TestCase):
    def test_split_chart_and_no_guessed_roll(self):
        def line(t,x,y):return {'text':t,'rect':[x,y,x+len(t)*3,y+6]}
        items=[line('FORWARD HITS',20,100),line('1-5:',23,110),line('Retro Thrust',45,110),line('6-20:',23,118),line('Structure',45,118)]
        self.assertEqual(prep.chart_candidates(items)['forward']['rows'],[[1,5,'Retro Thrust'],[6,20,'Structure']])
        self.assertEqual(prep.chart_candidates(items[:-1])['forward']['method'],'incomplete-or-ambiguous')
        self.assertNotEqual(prep.chart_candidates(items+[line('Other',90,110)])['forward']['method'],'positioned-text')

    def test_real_datacard_aliases_and_conflicts(self):
        # Printed spellings observed in the Centauri archive; synthetic geometry.
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.insert_text((30,30),'Class: Medium Ship\nInitiative Penalty: -4\nExtra Deficit: -2\nFwd/Aft Def: 12 (15)\nStb/Port Defense: 14')
            fields=prep.fields_from_page(p,prep.lines(p))
            self.assertEqual(fields['class']['value'],'medium')
            self.assertEqual(fields['initiativeBonus']['value'],-4)
            self.assertEqual(fields['extraPower']['value'],-2)
            self.assertEqual(fields['shieldedDefence.aft']['value'],15)
            p.insert_text((30,150),'Initiative Bonus: 12\nExtra Power: 2\nFwd/Aft Defense: 11')
            fields=prep.fields_from_page(p,prep.lines(p))
            for key in ('initiativeBonus','extraPower','defence.forward','defence.aft'):
                self.assertNotIn(key,fields)

    def test_groups_and_reference_candidates(self):
        rs=[(10,10,16,16),(16,10,22,16),(50,50,56,56)]
        gs=prep.groups(rs);self.assertEqual([len(g) for g in gs],[2,1])
        self.assertEqual(prep.footprint(gs[0]),prep.footprint([[100,100,106,106],[106,100,112,106]]))
        matches=prep.classify(gs[0],[],[{'hull':'reference','system':'engine','kind':'engine','weaponId':None,'shape':prep.footprint(gs[0]),'outline':set()}])
        self.assertEqual(matches[0]['kind'],'engine')
        self.assertEqual(matches[0]['outlineSimilarity'],0)

    def test_bulk_archive_skips_registered_and_preserves_unreviewed_drafts(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            def make(points):
                with fitz.open() as d:
                    p=d.new_page(width=612,height=792)
                    p.insert_text((30,30),'Point Value: '+str(points)+'\nRamming Value: 100\nFwd/Aft Def: 11\nTurn Cost: 2/3 Speed')
                    p.draw_rect(fitz.Rect(100,100,106,106));p.draw_rect(fitz.Rect(106,100,112,106))
                    return d.tobytes()
            old,new=make(300),make(350);digest=hashlib.sha256(old).hexdigest()
            with zipfile.ZipFile(root/'ships.zip','w') as z:
                z.writestr('reference.pdf',old);z.writestr('candidate.pdf',new);z.writestr('duplicate.pdf',new)
            h={'id':'reference','source':{'sha256':digest,'page':1},'selectable':True,'automaticCombatReady':True,'scs':{'systems':[{'id':'engine','kind':'engine','verified':True,'damageBoxes':[{'rect':[100,100,106,106]},{'rect':[106,100,112,106]}]}]}}
            report=prep.prepare([root/'ships.zip'],root/'output',[h],[])
            self.assertEqual(len(report['registered']),1);self.assertEqual(len(report['drafts']),1);self.assertEqual(len(report['duplicates']),1)
            self.assertFalse(report['errors']);self.assertEqual(report['referenceTemplates'],1)
            f=root/'output'/hashlib.sha256(new).hexdigest();d=json.loads((f/'ship-draft.json').read_text())
            self.assertEqual(d['record']['combatPoints'],350);self.assertEqual(d['record']['rammingFactor'],100)
            self.assertEqual(d['record']['turnCostRatio'],{'numerator':2,'denominator':3})
            self.assertFalse(d['record']['selectable']);self.assertFalse(d['record']['automaticCombatReady'])
            self.assertEqual(d['systemCandidates'][0]['referenceMatches'][0]['kind'],'engine')
            self.assertFalse(d['systemCandidates'][0]['verified'])
            self.assertFalse((f/'ship.json').exists());self.assertFalse((f/'source-review.json').exists())
            self.assertEqual((f/'source.pdf').read_bytes(),new)
            with self.assertRaises(FileExistsError):prep.prepare([root/'ships.zip'],root/'output',[h],[])

    def test_unusual_layouts_are_preserved_without_registration(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with fitz.open() as d:
                p=d.new_page(width=612,height=792)
                p.insert_text((30,30),'Class: Medium Ship')
                p=d.new_page(width=595,height=842)
                p.insert_text((30,30),'Point Value: 350')
                data=d.tobytes()
            (root/'multi.pdf').write_bytes(data)
            digest=hashlib.sha256(data).hexdigest()
            report=prep.prepare([root/'multi.pdf'],root/'output',[],[])
            self.assertFalse(report['errors'])
            self.assertFalse(report['drafts'])
            self.assertEqual(report['layoutReview'][0]['pages'],2)
            folder=root/'output'/digest
            self.assertEqual((folder/'source.pdf').read_bytes(),data)
            pages=json.loads((folder/'layout-review.json').read_text())['pages']
            self.assertEqual(pages[0]['fieldEvidence']['class']['value'],'medium')
            self.assertEqual(pages[1]['fieldEvidence']['combatPoints']['value'],350)
            self.assertFalse((folder/'ship.json').exists())
            self.assertFalse((folder/'source-review.json').exists())

    def test_labelled_outline_owns_staggered_cells_and_excludes_strays(self):
        c=prep.components
        def outline(x,y,scale,seq):
            pts=[fitz.Point(x+a*scale,y+b*scale) for a,b in
                 [(0,0),(2,2),(10,2),(12,0),(12,10),(9,13),(3,13),(0,10),(0,0)]]
            return {'rect':fitz.Rect(x,y,x+12*scale,y+13*scale),
                    'items':[('l',a,b) for a,b in zip(pts,pts[1:])],
                    'fill':(1,1,1),'seqno':seq}
        legend=outline(20,100,1,1)
        icon=outline(200,250,3,2)
        frame={'rect':fitz.Rect(15,85,115,145),'items':[],
               'fill':None,'seqno':0}
        items=[{'text':'ICON RECOGNITION','rect':[18,88,100,98]},
               {'text':'Thruster','rect':[43,102,82,110]}]
        cells=[(213,259,219,265),(210,265,216,271),(216,265,222,271),(400,400,406,406)]
        self.assertEqual(c.signature(legend),c.signature(icon))
        found,rest=c.component_candidates([frame,legend,icon],cells,items)
        self.assertEqual(len(found),1)
        self.assertEqual(found[0]['kind'],'thruster')
        self.assertEqual(len(found[0]['cells']),3)
        self.assertFalse(found[0]['verified'])
        self.assertEqual(rest,[cells[-1]])
        # A source outline without a label must not invent a component type.
        found,rest=c.component_candidates([icon],cells,[])
        self.assertFalse(found)
        self.assertEqual(rest,cells)

    def test_exact_source_component_audit_flags_kind_difference(self):
        c=prep.components
        cells=[[10,10,16,16],[16,10,22,16]]
        found=[{'cells':cells,'kind':'sensor','labels':['sensors'],
                'evidence':'local-legend','verified':False}]
        profiles=[{'id':'reference','scs':{'systems':[
            {'id':'engine','kind':'engine','verified':True,
             'damageBoxes':[{'rect':r} for r in cells]}]}}]
        r=c.compare_components(found,profiles)
        self.assertEqual(r[0]['status'],'review-kind-difference')
        self.assertEqual(r[0]['sourceKindCandidate'],'sensor')
        self.assertEqual(profiles[0]['scs']['systems'][0]['kind'],'engine')

    def test_shuttle_tracks_are_separate_and_require_matching_complement(self):
        c=prep.components
        frame={'rect':fitz.Rect(100,100,220,180),'items':[]}
        items=[{'text':'HANGAR','rect':[103,99,150,113]},
               {'text':'2 Shuttles: Thrust: 4','rect':[103,115,200,125]}]
        groups=[[(105,140,111,146),(111,140,117,146)],
                [(105,150,111,156),(111,150,117,156)],
                [(300,300,306,306)]]
        tracks,rest=c.shuttle_track_candidates([frame],items,groups)
        self.assertEqual(len(tracks),2)
        self.assertEqual(rest,[groups[-1]])
        self.assertFalse(tracks[0]['verified'])
        items[1]['text']='3 Shuttles: Thrust: 4'
        tracks,rest=c.shuttle_track_candidates([frame],items,groups)
        self.assertFalse(tracks)
        self.assertEqual(rest,groups)

    def test_numeric_symbols_keep_armour_power_and_rating_distinct(self):
        c=prep.components
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.draw_circle(fitz.Point(90,120),6,fill=(1,1,1))
            pts=[fitz.Point(150,114),fitz.Point(156,120),fitz.Point(150,126),fitz.Point(144,120),fitz.Point(150,114)]
            p.draw_polyline(pts,fill=(1,1,1))
            items=[{'text':'5','rect':[88,116,92,124]},
                   {'text':'0','rect':[148,116,152,124]},
                   {'text':'8','rect':[116,103,120,110]}]
            candidate={'kind':'engine','labels':['engine'],'rect':[100,100,140,140],
                       'cells':[[112,115,118,121]]}
            result=c.component_values(p.get_drawings(),items,[candidate])[0]
            self.assertEqual({k:v['value'] for k,v in result['values'].items()},
                             {'armour':5,'powerRequired':0,'iconValue':8})
            # A plain number cannot be substituted for a missing power diamond.
            result=c.component_values([],items,[candidate])[0]
            self.assertNotIn('powerRequired',result['values'])
            self.assertNotIn('armour',result['values'])

    def test_numeric_symbols_reject_equally_close_owners(self):
        c=prep.components
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.draw_circle(fitz.Point(150,120),6,fill=(1,1,1))
            items=[{'text':'5','rect':[148,116,152,124]}]
            a={'kind':'structure','labels':['structure'],'rect':[100,100,140,140],'cells':[]}
            b={'kind':'structure','labels':['structure'],'rect':[160,100,200,140],'cells':[]}
            result=c.component_values(p.get_drawings(),items,[a,b])
            self.assertTrue(all('armour' not in x['values'] for x in result))

    def test_printed_weapon_power_and_registered_comparison(self):
        c=prep.components
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.draw_rect(fitz.Rect(400,100,500,160))
            p.draw_polyline([fitz.Point(490,124),fitz.Point(496,130),fitz.Point(490,136),
                             fitz.Point(484,130),fitz.Point(490,124)],fill=(1,1,1))
            items=[{'text':'Battle Laser','rect':[403,101,455,109]},
                   {'text':'Class: Laser','rect':[403,112,455,119]},
                   {'text':'Damage: 4d10+12','rect':[403,122,467,129]},
                   {'text':'6','rect':[488,126,492,134]}]
            candidate={'kind':'weapon','labels':['battle laser'],'rect':[100,100,130,140],
                       'cells':[[110,115,116,121]],'evidence':'local-legend'}
            candidate['numericEvidence']=c.component_values(p.get_drawings(),items,[candidate])[0]
            self.assertEqual(candidate['numericEvidence']['values']['powerRequired']['value'],6)
            profiles=[{'id':'test','scs':{'systems':[{'id':'laser','kind':'weapon',
                        'verified':True,'weaponCardId':'battle-laser',
                        'damageBoxes':[{'rect':[110,115,116,121]}]}]}}]
            result=c.compare_components([candidate],profiles,[{'id':'battle-laser','powerRequired':5}])
            self.assertEqual(result[0]['numericComparisons'][0]['status'],'review-value-difference')

    def test_seven_hex_firing_arc_and_full_circle(self):
        a=prep.weapon_arcs
        hub=fitz.Point(100,100)
        def line(p,q):return ('l',p,q)
        def hexagon(x,y,i):
            pts=[fitz.Point(x+u,y+v) for u,v in [(-.85,-1.7),(.85,-1.7),(1.7,0),(.85,1.7),(-.85,1.7),(-1.7,0),(-.85,-1.7)]]
            return {'items':[line(p,q) for p,q in zip(pts,pts[1:])],'rect':fitz.Rect(x-1.7,y-1.7,x+1.7,y+1.7),'seqno':i,'fill':None}
        hexes=[hexagon(100+x,100+y,i+10) for i,(x,y) in enumerate([(0,0),(0,-3.4),(0,3.4),(-2.55,-1.7),(2.55,-1.7),(-2.55,1.7),(2.55,1.7)])]
        left,right,top=fitz.Point(93.25,94.94),fitz.Point(106.75,94.94),fitz.Point(100,91.56)
        wedge={'rect':fitz.Rect(93.25,91.56,106.75,100),'fill':(.4,.4,.4),'seqno':8,
               'items':[line(hub,left),('c',left,left,fitz.Point(96,91.56),top),
                        ('c',top,fitz.Point(104,91.56),right,right),line(right,hub)]}
        r=a.arc_candidates([wedge]+hexes)
        self.assertEqual([(x['start'],x['end'],x['coverageDegrees']) for x in r],[(300,60,120)])
        self.assertFalse(a.arc_candidates([wedge]+hexes[:-1]))
        with fitz.open() as d:
            p=d.new_page()
            p.draw_circle(hub,7,fill=(.4,.4,.4))
            circle=p.get_drawings()[0]
            r=a.arc_candidates([circle]+hexes)
            self.assertEqual(r[0]['coverageDegrees'],360)
            self.assertFalse(r[0]['verified'])

    def test_mount_assignment_and_shared_arc_ambiguity(self):
        a=prep.weapon_arcs
        weapons=[{'rect':[100,100,120,140]},{'rect':[140,100,160,140]}]
        items=[{'center':[110,90]},{'center':[130,90]}]
        r=a.unique_assign(items,weapons,lambda t:fitz.Point(t['center']),30,3)
        self.assertEqual(r,{0:items[0]})
        self.assertEqual(a.unique_assign([items[0],{'center':[111,91]}],weapons,lambda t:fitz.Point(t['center']),30,3),{})

    def test_section_assignment_uses_dividers_and_shared_chart(self):
        s=prep.sections
        def label(t,x,y,X,Y):return {'text':t,'rect':[x,y,X,Y]}
        def divider(x,y,X,Y):
            return {'rect':fitz.Rect(x,y,X,Y),'items':[('l',fitz.Point(x,y),fitz.Point(X,Y))],
                    'width':1.5,'color':(0,0,0),'seqno':0}
        def chart(rows):return {'rows':rows,'method':'positioned-text'}
        items=[label('FORWARD',170,140,230,154),label('PRIMARY',170,290,230,304),
               label('AFT',185,320,215,334),label('PORT',95,220,109,260),
               label('STARBOARD',291,215,305,265)]
        charts={'forward':chart([[1,18,'Battle Laser'],[19,20,'PRIMARY Hit']]),
                'side':chart([[1,18,'Battle Laser'],[19,20,'PRIMARY Hit']]),
                'aft':chart([[1,20,'Main Thrust']]),
                'primary':chart([[1,20,'Sensors']])}
        items.extend(label(k.upper()+' HITS',10,i*20,80,i*20+8) for i,k in enumerate(charts))
        drawings=[divider(150,158,250,158),divider(150,309,250,309),
                  divider(110,205,110,275),divider(290,205,290,275)]
        def component(k,name,r):return {'kind':k,'labels':[name],'cells':[r]}
        cs=[component('weapon','battle laser',[190,100,196,106]),
            component('weapon','battle laser',[75,230,81,236]),
            component('weapon','battle laser',[320,230,326,236]),
            component('sensor','sensors',[190,230,196,236]),
            component('thruster','thruster',[190,350,196,356])]
        r=s.assign_sections(cs,charts,items,drawings)
        self.assertEqual([c['sectionCandidate'] for c in r['components']],
                         ['forward','port','starboard','primary','aft'])
        side=next(c for c in r['hitLocationCandidates'] if c['chart']=='side')
        self.assertEqual(side['componentIndicesBySection'],{'port':[1],'starboard':[2]})
        redirect=next(c for c in r['hitLocationCandidates'] if c.get('redirectCandidate'))
        self.assertEqual(redirect['componentIndices'],[])
        self.assertFalse(any(c['verified'] for c in r['components']))
        # Side labels alone do not create separate structural sections.
        del charts['side']
        items=[i for i in items if i['text']!='SIDE HITS']
        charts['primary']=chart([[1,20,'Port/Stb Thrust']])
        cs=[component('thruster','thruster',[75,230,81,236])]
        self.assertEqual(s.assign_sections(cs,charts,items,drawings)['components'][0]['sectionCandidate'],'primary')
        # A geometric contradiction must stay unresolved.
        charts['primary']=chart([[1,20,'Sensors']])
        cs=[component('sensor','sensors',[190,100,196,106])]
        r=s.assign_sections(cs,charts,items,drawings)['components'][0]
        self.assertIsNone(r['sectionCandidate'])
        self.assertIn('geometry-chart-conflict',r['reviewRequired'])
        # A component straddling an actual divider is not rescued by a unique chart.
        cs=[component('sensor','sensors',[190,156,196,162])]
        self.assertIsNone(s.assign_sections(cs,charts,items,drawings)['components'][0]['sectionCandidate'])

    def test_section_chart_recovery_and_ambiguity(self):
        s=prep.sections
        text='AFT HITS\n1-8: Main Thrust\n9:\nJump Engine\n10-20: Aft Structure\n'
        r=s.complete_charts([],{},text)
        self.assertTrue(s.chart_complete(r['aft']))
        self.assertEqual(r['aft']['rows'][1],[9,9,'Jump Engine'])
        conflict={'aft':{'method':'positioned-text','rows':[[1,20,'Structure']]}}
        self.assertFalse(s.chart_complete(s.complete_charts([],conflict,text)['aft']))
        self.assertFalse(s.chart_complete(s.complete_charts([],{},text+text)['aft']))
        # An incomplete chart is never treated as evidence of absence.
        items=[{'text':'PRIMARY HITS','rect':[10,10,50,20]},{'text':'AFT HITS','rect':[10,30,50,40]}]
        charts={'primary':{'method':'positioned-text','rows':[[1,20,'Sensors']]},
                'aft':{'method':'incomplete-or-ambiguous','rows':[]}}
        cs=[{'kind':'sensor','labels':['sensors'],'cells':[[100,100,106,106]]}]
        self.assertIsNone(s.assign_sections(cs,charts,items,[])['components'][0]['sectionCandidate'])

    def test_historical_refits_are_separate_and_registered_sources_stay_reviewable(self):
        r=prep.refits
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with fitz.open() as d:
                p=d.new_page(width=612,height=792)
                p.insert_text((25,30),'Point Value: 300',fontsize=9)
                p.draw_rect(fitz.Rect(100,100,106,106))
                p.draw_rect(fitz.Rect(480,400,600,700))
                for y,title,points in [(400,'1985 Refit',320),(530,'2005 Refit (includes 1985 Refit)',340)]:
                    p.draw_rect(fitz.Rect(480,y,600,y+20),fill=(.1,.1,.1))
                    p.insert_text((483,y+12),title,fontsize=6,color=(1,1,1))
                    p.insert_text((483,y+32),'Point Value: '+str(points),fontsize=7)
                    p.insert_text((483,y+42),'1. Replace Laser 1 with',fontsize=7)
                    p.insert_text((487,y+50),'Beam 1 and 2',fontsize=7)
                    p.draw_rect(fitz.Rect(500,y+80,506,y+86))
                data=d.tobytes()
            source=root/'historical.pdf';source.write_bytes(data)
            digest=hashlib.sha256(data).hexdigest()
            with fitz.open(stream=data,filetype='pdf') as d:
                p=d[0];cells=prep.audit.rectangles(p)
                report=r.analyse(p,p.get_drawings(),cells)
                self.assertEqual([x['year'] for x in report['panels']],[1985,2005])
                self.assertEqual(report['panels'][1]['includesYears'],[1985])
                self.assertEqual([x['pointValue'] for x in report['panels']],[320,340])
                self.assertEqual(report['panels'][0]['instructions'][0]['toPrinted'],'Beam 1 and 2')
                self.assertEqual([len(x['alternateCells']) for x in report['panels']],[1,1])
                _,_,base=r.exclude_alternates(report,prep.lines(p),p.get_drawings(),cells)
                self.assertEqual(len(base),1)
                self.assertNotIn('340',r.base_text(p,report))
            result=prep.prepare([source],root/'drafts',[],[])
            self.assertFalse(result['errors'])
            draft=json.loads((root/'drafts'/digest/'ship-draft.json').read_text())
            self.assertEqual(draft['record']['combatPoints'],300)
            self.assertEqual(len(draft['historicalRefitEvidence']['panels']),2)
            self.assertFalse(draft['record']['selectable'])
            self.assertFalse((root/'drafts'/digest/'ship.json').exists())
            self.assertFalse((root/'drafts'/digest/'source-review.json').exists())
            registered=[{'id':'existing','source':{'sha256':digest,'page':1},'scs':{'systems':[]}}]
            result=prep.prepare([source],root/'known',registered,[])
            self.assertFalse(result['errors']);self.assertFalse(result['drafts'])
            self.assertEqual(result['historicalRefitReview'][0]['registeredIds'],['existing'])
            folder=root/'known'/digest
            self.assertEqual((folder/'source.pdf').read_bytes(),data)
            self.assertTrue((folder/'refit-review.json').exists())
            self.assertFalse((folder/'ship.json').exists())
            self.assertFalse((folder/'source-review.json').exists())

    def test_refit_ratings_and_marked_cells_remain_source_evidence(self):
        r=prep.refits
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.draw_rect(fitz.Rect(300,100,495,190))
            for x,y,t in [(304,112,'ARMOR REFIT'),(304,125,'System'),(434,125,'1912'),(470,125,'1966'),
                          (304,139,'Retro Thrust'),(439,139,'3'),(475,139,'4'),
                          (304,153,'SENSOR REFIT'),(304,166,'Sensor Rating'),(439,166,'9'),(475,166,'10')]:
                p.insert_text((x,y),t,fontsize=7)
            p.insert_text((20,50),'Unreliable (After 2195)',fontsize=8)
            p.insert_text((20,60),'Vulnerable to Criticals',fontsize=8)
            p.insert_text((20,80),'Remove shaded and hatched boxes',fontsize=8)
            p.draw_rect(fitz.Rect(100,200,106,206),fill=(.65,.65,.65))
            p.draw_rect(fitz.Rect(106,200,112,206))
            p.draw_rect(fitz.Rect(112,200,118,206))
            for offset in (0,1.5,3):
                p.draw_line(fitz.Point(112+offset,200),fitz.Point(115+offset,203))
            report=r.analyse(p,p.get_drawings(),[(100,200,106,206),(106,200,112,206),(112,200,118,206)])
            self.assertEqual(report['ratingTables'][0]['years'],[1912,1966])
            self.assertEqual(report['ratingTables'][0]['rows'][0]['valuesByYear']['1966']['value'],4)
            self.assertEqual(report['ratingTables'][0]['rows'][1]['valuesByYear']['1912']['value'],9)
            self.assertEqual(report['conditionalServiceNotes'][0]['year'],2195)
            self.assertEqual(report['conditionalServiceNotes'][0]['relation'],'after')
            self.assertEqual([m['marks'] for m in report['markedCells']],[['shaded'],['hatched']])
            self.assertFalse(report['verified'])
            # No shading/trait inference is allowed in an otherwise unlabelled drawing.
            self.assertEqual(r.analyse(p,[],[])['markedCells'],[])

    def test_unbounded_refit_never_excludes_base_geometry(self):
        r=prep.refits
        with fitz.open() as d:
            p=d.new_page(width=612,height=792)
            p.draw_rect(fitz.Rect(480,400,600,420),fill=(.1,.1,.1))
            p.insert_text((483,412),'2005 Refit',fontsize=7,color=(1,1,1))
            p.insert_text((483,432),'Point Value: 340',fontsize=7)
            p.draw_rect(fitz.Rect(500,500,506,506))
            cells=[(500,500,506,506)]
            report=r.analyse(p,p.get_drawings(),cells)
            self.assertEqual(len(report['panels']),1)
            self.assertFalse(report['panels'][0]['bounded'])
            self.assertEqual(report['panels'][0]['alternateCells'],[])
            self.assertEqual(r.exclude_alternates(report,prep.lines(p),p.get_drawings(),cells)[2],cells)

    def test_fighter_fields_tracks_and_source_routing(self):
        f=prep.fighters
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with fitz.open() as doc:
                p=doc.new_page(width=612,height=792)
                p.insert_text((30,25),'Flight Level Combat\nDo not use flight level\ncombat for this unit.\nClass: Heavy Fighters\nPoint Value: 42 each\nFree Thrust: 12\nJinking Limit: 8 Levels\nTurn Cost: 1/3 Speed\nTurn Delay: 0',fontsize=8)
                p.insert_text((450,40),'Light Particle Gun\nNumber of Guns: 2 (Linked)\nDamage: 1d6+2\nRange Penalty: -2 per hex',fontsize=8)
                p.insert_text((28,290),'Flight #1',fontsize=8,rotate=90)
                p.insert_text((93,250),'Ftr #1',fontsize=8)
                p.insert_text((24,305),'Dropped Out',fontsize=8)
                p.insert_text((24,317),'Ftr Destroyed',fontsize=8)
                for r in [(99,254,105,260),(105,254,111,260),(99,260,105,266),(99,298,105,304),(99,310,105,316)]:p.draw_rect(fitz.Rect(r))
                data=doc.tobytes()
            source=root/'fighter.pdf';source.write_bytes(data);digest=hashlib.sha256(data).hexdigest()
            with fitz.open(stream=data,filetype='pdf') as doc:
                p=doc[0];self.assertTrue(f.classify(p));e=f.analyse(p,prep.audit.rectangles(p))
                self.assertEqual(e['fieldEvidence']['combatPoints']['value'],42)
                self.assertEqual(e['fieldEvidence']['freeThrust']['value'],12)
                self.assertTrue(e['flightLevelCombatProhibited'])
                self.assertEqual(len(e['weaponCardCandidates']),1)
                self.assertEqual(e['weaponCardCandidates'][0]['printedFields']['number of guns'],['2 (Linked)'])
                self.assertEqual(len(e['fighterTracks']),1)
                self.assertEqual(len(e['fighterTracks'][0]['damageCells']),3)
                self.assertEqual(e['fighterTracks'][0]['dropoutCell'],[99,298,105,304])
                self.assertEqual(e['fighterTracks'][0]['destroyedCell'],[99,310,105,316])
                self.assertFalse(e['verified'])
            report=prep.prepare([source],root/'out',[],[],fighter_profiles=[{'id':'fighter','source':{'sha256':digest,'page':1},'combatPoints':42}])
            self.assertFalse(report['errors']);self.assertFalse(report['drafts'])
            self.assertEqual(len(report['fighterDrafts']),1);self.assertEqual(len(report['registeredFighterAudit']),1)
            folder=root/'out'/digest
            self.assertEqual((folder/'source.pdf').read_bytes(),data)
            draft=json.loads((folder/'fighter-page-1'/'fighter-draft.json').read_text())
            self.assertFalse(draft['selectable']);self.assertFalse(draft['automaticCombatReady'])
            self.assertFalse(list(folder.rglob('ship.json')));self.assertFalse(list(folder.rglob('source-review.json')))
            with fitz.open() as doc:
                p=doc.new_page();p.insert_text((30,30),'Ftr #1\nFighter Complement: 6\nHangar')
                self.assertFalse(f.classify(p))

    def test_fighter_source_fields_fail_closed(self):
        f=prep.fighters
        fields,conflicts=f.fields('Point Value: 295\nIn Service: Primordial\nFree Thrust: 10\nFree Thrust: 12\nTurn Delay: 1/4 Speed')
        self.assertNotIn('combatPoints',fields)
        self.assertEqual(fields['unqualifiedPointValue']['value'],295)
        self.assertEqual(fields['serviceEra']['value'],'Primordial')
        self.assertNotIn('serviceYear',fields)
        self.assertNotIn('freeThrust',fields)
        self.assertIn('freeThrust',conflicts)
        self.assertEqual(fields['turnDelayPrinted']['value'],'1/4 Speed')

    def test_cli_assembles_review_candidate_without_importable_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            with fitz.open() as d:
                p=d.new_page(width=612,height=792)
                p.insert_text((220,55),'Synthetic Test Cruiser',fontsize=19)
                p.insert_text((220,30),'Version 1: 2E/SF',fontsize=7)
                p.insert_text((25,100),'Class: Capital Ship\nPoint Value: 350\nExtra Power: 0',fontsize=8)
                p.draw_rect(fitz.Rect(100,180,106,186))
                data=d.tobytes()
            source=root/'source.pdf';source.write_bytes(data)
            repo=Path(__file__).resolve().parent.parent
            command=['node','scripts/import-ship.mjs','--prepare',str(source),'--output',str(root/'out')]
            run=subprocess.run(command,cwd=repo,check=True,capture_output=True,text=True)
            report=json.loads(run.stdout)
            self.assertEqual(report['assembly']['ships'],1)
            self.assertEqual(report['assembly']['registrationAllowed'],0)
            folder=root/'out'/hashlib.sha256(data).hexdigest()
            candidate=json.loads((folder/'bundle-candidate.json').read_text())
            self.assertEqual(candidate['candidate']['combatPoints'],350)
            self.assertEqual(candidate['candidate']['extraPower'],0)
            self.assertFalse(candidate['registrationAllowed'])
            self.assertFalse(candidate['candidate']['selectable'])
            self.assertFalse(candidate['schemaValidation']['valid'])
            self.assertFalse(list((root/'out').rglob('ship.json')))
            self.assertFalse(list((root/'out').rglob('source-review.json')))
            self.assertEqual((folder/'source.pdf').read_bytes(),data)

    def test_weapon_candidates_never_silently_override(self):
        cards=[{'name':'Lt Particle Beam','fields':{'damage':'1d10+4'}}]
        r=prep.weapon_matches(cards,[{'id':'light-particle-beam','name':'Light Particle Beam','damage':'1d10+5'}])
        self.assertEqual(r[0]['registeredId'],'light-particle-beam');self.assertEqual(r[0]['status'],'review-difference')


class HistoricalReconstructionTests(unittest.TestCase):
    def test_transplant_and_reject_unresolved_geometry(self):
        import importlib.util
        import fitz
        import hashlib
        from pathlib import Path
        spec=importlib.util.spec_from_file_location("historical_converter",Path(__file__).with_name("import-scs.py"))
        converter=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(converter)
        with fitz.open() as doc:
            page=doc.new_page(width=612,height=792)
            page.draw_rect(fitz.Rect(20,20,26,26))
            page.draw_rect(fitz.Rect(100,100,106,106))
            page.insert_text((40,40),"Base",fontname="helv")
            data=doc.tobytes()
        digest=hashlib.sha256(data).hexdigest()
        def record(id,box):
            return {"id":id,"source":{"sha256":digest,"page":1},"serviceYear":1900,
                    "combatPoints":100,"scs":{"systems":[{"boxes":1,"damageBoxes":[{"rect":box}]}]}}
        base=record("base",[20,20,26,26])
        target=record("refit",[30,30,36,36])
        target.update(historicalRefitOf="base",servicePeriod={"start":2000},combatPoints=110)
        recipe={"sourceSha256":digest,"baseId":"base","targetId":"refit","year":2000,"points":110,
                "erase":[{"rect":[19,19,27,27],"evidence":"retired original"},
                         {"rect":[29,29,37,37],"evidence":"replacement location"},
                         {"rect":[99,99,107,107],"evidence":"remove original alternate panel"}],
                "copy":[{"source":[99,99,107,107],"destination":[29,29,37,37],"evidence":"printed alternate"}]}
        svg,report=converter.reconstruct_bytes(data,base,target,recipe,{"Helvetica":"Arial"})
        self.assertIn(b"historical-reconstruction-copy-0",svg)
        import xml.etree.ElementTree as ET
        root=ET.fromstring(svg)
        ns="{http://www.w3.org/2000/svg}"
        self.assertFalse(any(e.tag==ns+"text" for d in root.findall(ns+"defs") for e in d.iter()))
        ids=[e.get("id") for e in root.iter() if e.get("id")]
        self.assertEqual(len(ids),len(set(ids)))
        self.assertEqual(report["matchedRegisteredCells"],1)
        self.assertEqual(report["retiredCells"],1)
        self.assertEqual(report["serviceYear"],2000)
        self.assertFalse(report["registrationAllowed"])
        self.assertEqual(report["visual_acceptance"],"pending")
        for changes,message in [({"copy":[]},"Missing or ambiguous source damage cell"),
            ({"sourceSha256":"wrong"},"Recipe source digest mismatch"),
            ({"year":1900},"Refit date or points mismatch"),
            ({"erase":recipe["erase"][1:]},"Retired cell remains visible")]:
            with self.assertRaisesRegex(ValueError,message):
                converter.reconstruct_bytes(data,base,target,{**recipe,**changes},{"Helvetica":"Arial"})


    def test_original_historical_base_and_blank_overlay(self):
        import importlib.util
        import fitz
        import hashlib
        from pathlib import Path
        spec=importlib.util.spec_from_file_location("historical_converter",Path(__file__).with_name("import-scs.py"))
        converter=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(converter)
        with fitz.open() as doc:
            p=doc.new_page(width=612,height=792)
            p.draw_rect(fitz.Rect(20,20,26,26))
            p.draw_rect(fitz.Rect(100,100,106,106))
            p.insert_text((40,40),"Base",fontname="helv")
            data=doc.tobytes()
        digest=hashlib.sha256(data).hexdigest()
        base={"id":"base","source":{"sha256":digest,"page":1},"serviceYear":1900,
              "servicePeriod":{"start":1900,"end":1999},"combatPoints":100,
              "scs":{"systems":[{"boxes":1,"damageBoxes":[{"rect":[20,20,26,26]}]}]}}
        recipe={"sourceSha256":digest,"baseId":"base","targetId":"base","year":1900,"points":100,
                "erase":[{"rect":[99,99,107,107],"evidence":"inactive printed refit"}],
                "expectedUnassignedSourceSquares":0,
                "labels":[{"rect":[80,80,92,92],"font":"Arial","text":"7","x":[83],"y":90,"size":8,
                           "overlayBlank":True,"evidence":"blank rating"}]}
        svg,report=converter.reconstruct_bytes(data,base,base,recipe,{"Helvetica":"Arial"})
        self.assertEqual(report["matchedRegisteredCells"],1)
        self.assertEqual(report["unassignedSourceSquares"],0)
        self.assertFalse(report["registrationAllowed"])
        self.assertIn(b">7</",svg)
        with self.assertRaisesRegex(ValueError,"Unassigned source-square"):
            converter.reconstruct_bytes(data,base,base,{**recipe,"expectedUnassignedSourceSquares":1},{"Helvetica":"Arial"})
        with self.assertRaisesRegex(ValueError,"Blank label overlaps printed source text"):
            converter.reconstruct_bytes(data,base,base,{**recipe,"labels":[{**recipe["labels"][0],
                "rect":[39,29,75,43],"x":[40],"y":40}]},{"Helvetica":"Arial"})

    def test_exact_project_font_outlines(self):
        import importlib.util
        import xml.etree.ElementTree as ET
        from pathlib import Path
        path=Path(__file__).with_name("import-scs.py")
        spec=importlib.util.spec_from_file_location("historical_converter",path)
        converter=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(converter)
        source=b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text font-family="City" font-weight="500" font-size="9" fill="#231f20" transform="matrix(0 1 -1 0 0 792)"><tspan x="20 25 28" y="40">A 2</tspan></text></svg>'
        data,report=converter.outline_positioned_text(source,path.parent.parent/"public"/"fonts")
        root=ET.fromstring(data)
        ns="{http://www.w3.org/2000/svg}"
        self.assertEqual(report["outlinedGlyphs"],2)
        self.assertEqual(report["fontOutlines"]["City"]["postscript"],"CityMedium")
        self.assertFalse(list(root.iter(ns+"text")))
        self.assertEqual(len(list(root.iter(ns+"use"))),2)
        self.assertEqual(root.find(ns+"g").get("transform"),"matrix(0 1 -1 0 0 792)")
        self.assertIn(b"translate(28.00000000 40.00000000)",data)


class AutomaticHistoricalRecipeTests(unittest.TestCase):
    def fixture(self):
        import fitz
        import hashlib
        with fitz.open() as doc:
            p=doc.new_page(width=612,height=792)
            for r in ((20,100,26,106),(40,100,46,106),(430,220,436,226),(530,220,536,226),(555,240,561,246)):
                p.draw_rect(fitz.Rect(r))
            data=doc.tobytes()
        digest=hashlib.sha256(data).hexdigest()
        def track(id,rect):
            return {'id':id,'boxes':1,'damageBoxes':[{'id':id+':1','rect':list(rect)}]}
        common=track('structure',(20,100,26,106))
        old=track('weapon_1',(40,100,46,106))
        first=track('weapon_1',(430,220,436,226))
        second=track('weapon_2',(530,220,536,226))
        def hull(id,year,points,tracks,mounts):
            return {'id':id,'source':{'sha256':digest,'page':1},'serviceYear':1850,'servicePeriod':{'start':year},
                    'combatPoints':points,'scs':{'systems':tracks},'weaponMounts':mounts}
        base=hull('base',1850,100,[common,old],[{'id':'weapon_1','weaponId':'particle-projector'}])
        mid=hull('mid',1975,110,[common,first],[{'id':'weapon_1','weaponId':'light-particle-beam'}])
        late=hull('late',2007,120,[common,first,second],[{'id':'weapon_1','weaponId':'light-particle-beam'},{'id':'weapon_2','weaponId':'assault-laser'}])
        for h in (mid,late):h['historicalRefitOf']='base'
        history={'panels':[{'year':1975,'title':'1975 Refit','rect':[410,190,490,270],'bounded':True,'includesYears':[],'pointValue':110},
                           {'year':2007,'title':'2007 Refit','rect':[510,190,590,270],'bounded':True,'includesYears':[1975],'pointValue':120}],
                 'ratingTables':[]}
        return data,digest,base,mid,late,history

    def test_cumulative_geometry_and_unknown_cells(self):
        import fitz
        data,digest,base,mid,late,history=self.fixture()
        with fitz.open(stream=data,filetype='pdf') as doc:
            p=doc[0]; cells=prep.audit.rectangles(p)
            report=prep.refits.plan_historical(p,cells,base,[late,mid],digest,history)
            other=prep.refits.plan_historical(p,cells,base,[mid,late],digest,history)
        self.assertEqual(report,other)
        self.assertFalse(report['registrationAllowed'])
        self.assertEqual(report['sourceCells'],5)
        self.assertEqual(len(report['unassignedSourceCells']),1)
        a,b,c=report['configurations']
        self.assertEqual([v['year'] for v in (a,b,c)],[1850,1975,2007])
        self.assertEqual(c['printedDependencies'],[1975,2007])
        self.assertEqual(c['retainedMountIds'],['weapon_1'])
        self.assertEqual([v['geometry']['matchedCells'] for v in (a,b,c)],[2,2,3])
        self.assertEqual([v['geometry']['proposedRemovedCells'] for v in (a,b,c)],[2,2,1])
        self.assertEqual(a['panelActions'][0]['action'],'erase-candidate')
        # A full inactive 2007 panel would erase an unassigned square.
        self.assertEqual(a['panelActions'][1]['action'],'review')
        self.assertTrue(a['blockedRegions'])
        self.assertTrue(all(v['candidateRecipe']['candidateOnly'] for v in (a,b,c)))
        self.assertTrue(all(v['candidateRecipe']['expectedUnassignedSourceSquares']==1 for v in (a,b,c)))

    def test_missing_geometry_and_source_mismatch_fail_closed(self):
        import copy
        import fitz
        data,digest,base,mid,late,history=self.fixture()
        broken=copy.deepcopy(mid)
        broken['scs']['systems'][1]['damageBoxes'][0]['rect']=[100,400,106,406]
        with fitz.open(stream=data,filetype='pdf') as doc:
            p=doc[0]; cells=prep.audit.rectangles(p)
            report=prep.refits.plan_historical(p,cells,base,[broken,late],digest,history)
            self.assertTrue(report['configurations'][1]['geometry']['unmatched'])
            self.assertTrue(all(not v['candidateRecipe']['erase'] for v in report['configurations']))
            with self.assertRaisesRegex(ValueError,'Source identity mismatch'):
                prep.refits.plan_historical(p,cells,base,[mid,late],'0'*64,history)
            missing=prep.refits.plan_historical(p,cells,base,[late],digest,history)
            self.assertTrue(any('no supplied registered configuration' in s for s in missing['configurations'][1]['reviewItems']))

    def test_automatic_recipe_cannot_be_rendered_without_review(self):
        import importlib.util
        spec=importlib.util.spec_from_file_location('historical_converter',Path(__file__).with_name('import-scs.py'))
        converter=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(converter)
        with self.assertRaisesRegex(ValueError,'requires source and layout review'):
            converter.reconstruct_bytes(b'',{},{},{'candidateOnly':True})



    def test_coincident_vector_outlines_are_not_additional_cells(self):
        cells=[(10,10,16.75,16.75),(10,10.001,16.75,16.751),(16.75,10,23.5,16.75),
               (30,30,36.75,36.75),(30.02,30,36.77,36.75)]
        self.assertEqual(prep.refits.deduplicate_vector_cells(cells),[cells[0],cells[2],cells[3],cells[4]])
        self.assertEqual(prep.refits.deduplicate_vector_cells(reversed(cells)),[cells[0],cells[2],cells[3],cells[4]])

if __name__=='__main__':unittest.main()
