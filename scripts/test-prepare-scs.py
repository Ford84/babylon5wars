"""Test bulk source preparation and fail-closed draft separation."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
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

    def test_weapon_candidates_never_silently_override(self):
        cards=[{'name':'Lt Particle Beam','fields':{'damage':'1d10+4'}}]
        r=prep.weapon_matches(cards,[{'id':'light-particle-beam','name':'Light Particle Beam','damage':'1d10+5'}])
        self.assertEqual(r[0]['registeredId'],'light-particle-beam');self.assertEqual(r[0]['status'],'review-difference')

if __name__=='__main__':unittest.main()
