import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {designerBases,weaponTemplates,systemTemplates,newDraft,materialiseDraft,quoteDraft,parseDraft} from '../design/ship-designer.mjs';
import {designerFighters,getRaceProfile,raceForHull} from '../technology/race-registry.mjs';
import {buildShipyardSnapshot,shipyardModels} from '../catalogue/shipyard-snapshot.mjs';
import {compileTestHull} from '../catalogue/shipyard-test-hull.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
import {quoteResearchDraft} from '../valuation/universal-research.mjs';
test('all 21 Narn references preserve printed CP, geometry and source hulls',()=>{
 const bases=designerBases('narn');assert.equal(bases.length,21);
 for(const b of bases){const d=newDraft(b.id),h=hullProfile(b.id),before=JSON.stringify(h),m=materialiseDraft(d),q=quoteDraft(d);
  assert.equal(d.raceId,'narn');assert.equal(q.totalCP,b.cp,b.id);assert.equal(m.design.selectable,false);assert.equal(m.design.automaticCombatReady,false);
  const snap=buildShipyardSnapshot(d);assert.equal(snap.valuation.totalCP,b.cp);assert.equal(snap.geometry.systems.length,h.scs.systems.length);assert.equal(snap.approved,false);assert.equal(snap.engineering.approved,false);
  assert.deepEqual(parseDraft(JSON.stringify(d)),d);assert.equal(JSON.stringify(h),before);
 }
 console.log('NARN_REFERENCES '+bases.length);
});
test('Narn source templates include 15 weapon types and reject foreign equipment or unpriced approvals',()=>{
 const d=newDraft('narn-gquan-v3-2e-sf'),base=hullProfile(d.baseId),weapons=weaponTemplates('narn'),systems=systemTemplates('narn'),profile=getRaceProfile('narn');
 assert.equal(new Set(weapons.map(w=>w.weaponId)).size,15);
 for(const id of ['energy-mine','ion-torpedo','pulsar-mine','burst-beam','mag-gun','heavy-pulse-cannon','heavy-laser-cannon'])assert.ok(weapons.some(w=>w.weaponId===id),id);
 assert.ok(weapons.every(w=>w.hullId.startsWith('narn-')));assert.ok(systems.every(s=>s.id.startsWith('narn-')));assert.ok(!systems.some(s=>s.kind==='jammer'));
 assert.equal(raceForHull(base),profile);assert.equal(profile.capabilities.experimentalCombat,'research-pending');assert.equal(profile.approval,null);
 const t=weapons.find(w=>w.weaponId==='energy-mine'),added={...d,operations:[{type:'add-mount',templateId:t.id,section:'forward'}]};
 const m=materialiseDraft(added);assert.equal(m.design.weaponMounts.length,base.weaponMounts.length+1);assert.equal(m.design.weaponMounts.at(-1).arc.verified,false);assert.equal(quoteDraft(added).totalCP,null);
 assert.ok(engineeringReview({...m,draft:added}).checks.some(x=>x.code==='narn-specialist-weapon'));
 const edit={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:9}]};
 assert.equal(quoteDraft(edit).totalCP,null);assert.equal(quoteResearchDraft(edit).status,'provisional');assert.equal(buildShipyardSnapshot(edit).valuation.totalCP,null);
 for(const op of [{type:'add-mount',templateId:weaponTemplates('centauri')[0].id,section:'forward'},{type:'add-system',templateId:systemTemplates('minbari').find(s=>s.kind==='jammer').id,section:'primary'},{type:'edit-system',id:base.weaponMounts[0].id,field:'dedicatedPower',value:1},{type:'edit-hull',field:'elint',value:true}])assert.throws(()=>materialiseDraft({...d,operations:[op]}));
 assert.throws(()=>materialiseDraft({...d,enhancements:[{rule:'elite_crew'}]}),/eligibility/);
 assert.throws(()=>compileTestHull(buildShipyardSnapshot(d),{designId:'research',revision:1,combatPoints:625,confirmed:true,reviewNote:'Attempt to activate the Narn draft'}),/Narn.*unavailable/);
 console.log('NARN_TEMPLATES '+JSON.stringify({weaponTypes:profile.weaponIds.length,weaponTemplates:weapons.length,systemTemplates:systems.length,models:shipyardModels('narn').length}));
});
test('Narn fighter class restrictions, published fighter costs and assault shuttle reservations',()=>{
 const d=newDraft('narn-gquan-v3-2e-sf'),m=materialiseDraft(d),f=designerFighters(m.design);
 assert.deepEqual(f.map(x=>x.name).sort(),['Frazi Heavy Fighter','Gorith Medium Fighter','Tarza Torpedo Fighter']);
 const g=f.find(x=>/Gorith/.test(x.name)),p={...d,fighters:[{id:g.id,count:6}]};
 assert.equal(quoteDraft(p).totalCP,625+6*g.combatPoints);
 for(const id of ['narn-vakar-v2-2e-v4','narn-varnic-v2-2e-sf']){const v=newDraft(id),h=materialiseDraft(v).design;assert.deepEqual(designerFighters(h).map(x=>x.id),[g.id,'narn-tarza-v2-2e-sf']);assert.throws(()=>quoteDraft({...v,fighters:[{id:f.find(x=>/Frazi/.test(x.name)).id,count:1}]}),/incompatible/);}
 assert.throws(()=>quoteDraft({...d,fighters:[{id:'centauri-sentri-v3-2e-sf',count:6}]}),/incompatible/);
 const tl=newDraft('narn-tloth-v3-2e-sf'),report=engineeringReview({...materialiseDraft(tl),draft:tl});
 assert.equal(report.hangar.declaredSlots,26);assert.ok(report.checks.some(c=>c.code==='assault-reservation'));assert.equal(report.approved,false);
 assert.ok(shipyardModels('narn').every(m=>m.id.startsWith('narn-')));
});
