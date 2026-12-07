"""Small independent synthetic source checks; run with pinned PyMuPDF."""
import hashlib
import importlib.util
import tempfile
import unittest
import zipfile
from pathlib import Path
import fitz

spec=importlib.util.spec_from_file_location('audit_scs',Path(__file__).with_name('audit-scs.py'))
audit=importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)

class SourceAuditTests(unittest.TestCase):
    def test_pdf_direct_comparison_detects_changed_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'source.pdf'
            with fitz.open() as doc:
                page=doc.new_page(width=612,height=792)
                page.insert_text((30,30),'Point Value: 850\nInitiative Bonus: +7\nFwd/Aft Defense: 14\nTurn Cost 1 2 3 4 5 6 7 8 9 10 11 12')
                page.draw_rect(fitz.Rect(100,100,107,107))
                doc.save(path)
            record={'id':'test','source':{'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'page':1},'combatPoints':850,'initiativeBonus':7,'defence':{'forward':14,'aft':14},'turnCost':list(range(1,13)),'sensorStrength':12,'scs':{'systems':[{'id':'system','damageBoxes':[{'id':'one','rect':[100,100,107,107]}]}]}}
            result=audit.audit([path],[record])
            self.assertEqual(result['comparedRecords'],1)
            self.assertEqual(result['fieldCounts']['difference'],0)
            self.assertEqual(result['fieldCounts']['review'],1)
            self.assertEqual(result['results'][0]['geometry']['matchedPositions'],1)
            record['combatPoints']=851
            self.assertEqual(audit.audit([path],[record])['fieldCounts']['difference'],1)
            archive=Path(tmp)/'test.zip'
            with zipfile.ZipFile(archive,'w') as z:
                z.write(path,'Ships of the Fleet/source.pdf')
                z.writestr('__MACOSX/._source.pdf',b'not pdf')
            self.assertEqual(audit.audit([archive],[record])['documents'],1)
            record['source']['sha256']='0'*64
            result=audit.audit([archive],[record])
            self.assertEqual(result['comparedRecords'],0)
            self.assertEqual(result['unmatchedPages'],1)
            self.assertEqual(len(result['recordsWithoutSource']),1)

    def test_uncertain_values_and_weapon_cards(self):
        self.assertNotIn('combatPoints',audit.extract('Point Value: 700+50'))
        self.assertNotIn('combatPoints',audit.extract('Point Value: 700\nPoint Value: 750'))
        self.assertNotIn('sensorStrength',audit.extract('12'))
        cards=audit.printed_cards('Fusion Cannon\nClass: Molecular\nDamage: 1d10+9\nFire Control: +3/+3/+4\nRange Penalty: -1 per hex\nRate of Fire: 1 per turn')
        r={'weapons':[{'id':'fusion-cannon','name':'Fusion Cannon','class':'Molecular','damage':'1d10+8','fireControl':[3,3,4],'rangePenaltyPerHex':-1,'rangeHexesPerStep':1,'armingTurns':1}]}
        differences=[v for v in audit.compare_cards(r,cards) if v['status']=='difference']
        self.assertEqual([v['field'] for v in differences],['damage'])
        rows=audit.printed_charts('FORWARD HITS\n1-3: Retro Thrust\n4-20: Forward Struct\nOTHER')
        self.assertEqual(rows['forward'],[[1,3,'Retro Thrust'],[4,20,'Forward Struct']])

    def test_fire_control_na_preserves_three_printed_target_classes(self):
        for printed,expected in [('N/A/N/A/N/A',[None,None,None]),('+3/N/A/--',[3,None,None]),('n/a / +2 / -1',[None,2,-1])]:
            cards=audit.printed_cards('Test Weapon\nClass: Laser\nDamage: 1d10\nFire Control: '+printed)
            self.assertEqual(cards[0]['fields']['fireControl'],expected)
            self.assertIn('Fire Control: '+printed,cards[0]['printed'])
        card=audit.printed_cards('Test Weapon\nClass: Laser\nDamage: 1d10\nFire Control: N/A/+2')[0]
        self.assertNotIn('fireControl',card['fields'])

if __name__=='__main__':
    unittest.main()
