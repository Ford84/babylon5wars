import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {designerBases,weaponTemplates,systemTemplates,newDraft,materialiseDraft,quoteDraft,parseDraft} from '../design/ship-designer.mjs';
import {designerFighters,getRaceProfile} from '../technology/race-registry.mjs';
import {buildShipyardSnapshot,shipyardModels} from '../catalogue/shipyard-snapshot.mjs';
import {compileTestHull} from '../catalogue/shipyard-test-hull.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
import {quoteResearchDraft} from '../valuation/universal-research.mjs';
test('all 23 ordinary Minbari references support snapshots and printed costs without combat activation',()=>{
 const bases=designerBases('minbari');assert.equal(bases.length,23);assert.throws(()=>newDraft('minbari-grey-sharlin-v2-2e-sf'),/No reconciled published base/);let n=0;
 for(const b of bases){
  const d=newDraft(b.id),h=hullProfile(b.id),before=JSON.stringify(h),m=materialiseDraft(d),q=quoteDraft(d);
  assert.equal(d.raceId,'minbari');assert.equal(q.totalCP,b.cp,b.id);assert.equal(m.design.selectable,false);assert.equal(m.design.automaticCombatReady,false);
  const snapshot=buildShipyardSnapshot(d);assert.equal(snapshot.valuation.totalCP,b.cp);assert.equal(snapshot.geometry.systems.length,h.scs.systems.length);assert.equal(snapshot.approved,false);assert.equal(snapshot.engineering.approved,false);assert.equal(JSON.stringify(h),before);
  assert.deepEqual(parseDraft(JSON.stringify(d)),d);n++;
 }
 console.log('MINBARI_REFERENCES '+n);
});
test('source-derived templates are racially isolated and edited hulls remain unpriced',()=>{
 const d=newDraft('minbari-sharlin-v3-2e-sf'),base=hullProfile(d.baseId),weapons=weaponTemplates('minbari'),systems=systemTemplates('minbari');
 assert.ok(weapons.some(w=>w.weaponId==='fusion-cannon'));assert.ok(weapons.every(w=>w.hullId.startsWith('minbari-')));assert.ok(systems.every(s=>s.id.startsWith('minbari-')));
 assert.ok(systems.some(s=>s.kind==='jammer'));assert.ok(weapons.every(w=>getRaceProfile('minbari').weaponIds.includes(w.weaponId)));
 const t=weapons.find(x=>x.weaponId==='fusion-cannon');const added={...d,operations:[{type:'add-mount',templateId:t.id,section:'forward'}]};
 const h=materialiseDraft(added).design;assert.equal(h.weaponMounts.length,base.weaponMounts.length+1);assert.equal(h.weaponMounts.at(-1).arc.verified,false);assert.equal(quoteDraft(added).totalCP,null);
 const edit={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:13}]};assert.equal(quoteDraft(edit).totalCP,null);assert.equal(quoteResearchDraft(edit).status,'provisional');assert.equal(buildShipyardSnapshot(edit).valuation.totalCP,null);
 for(const op of [{type:'add-mount',templateId:weaponTemplates('centauri')[0].id,section:'forward'},{type:'edit-system',id:base.weaponMounts[0].id,field:'dedicatedPower',value:1},{type:'edit-hull',field:'elint',value:true},{type:'add-system',templateId:systems.find(s=>s.kind==='jammer').id,section:'primary'}])assert.throws(()=>materialiseDraft({...d,operations:[op]}));
 assert.throws(()=>materialiseDraft({...d,enhancements:[{rule:'elite_crew'}]}),/eligibility/);
});
test('Minbari fighter prices and engineering keep flyer reservations and approval gates',()=>{
 const d=newDraft('minbari-sharlin-v3-2e-sf'),m=materialiseDraft(d),f=designerFighters(m.design);
 assert.ok(f.some(x=>/Nial/i.test(x.name)));assert.ok(f.every(x=>x.faction==='Minbari'));
 const purchased={...d,fighters:[{id:f[0].id,count:6}]};assert.equal(quoteDraft(purchased).totalCP,1825+6*f[0].combatPoints);
 const report=engineeringReview({...materialiseDraft(purchased),draft:purchased});assert.equal(report.hangar.declaredSlots,28);assert.ok(report.checks.some(x=>x.code==='flyer-reservation'));assert.equal(report.approved,false);
 assert.throws(()=>quoteDraft({...d,fighters:[{id:'centauri-sentri-v3-2e-sf',count:6}]}),/incompatible/);
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(d),{designId:'research',revision:1,combatPoints:1825,confirmed:true,reviewNote:'Attempt to activate the Minbari draft'}),/Minbari.*unavailable/);
 assert.ok(shipyardModels('minbari').every(m=>m.id.startsWith('minbari-')));
});
