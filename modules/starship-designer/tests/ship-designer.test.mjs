import test from 'node:test';
import assert from 'node:assert/strict';
import {designerBases,weaponTemplates,systemTemplates,newDraft,materialiseDraft,quoteDraft,parseDraft} from '../design/ship-designer.mjs';
import {verifiedBase} from '../valuation/valuation-quote.mjs';
const id='centauri-primus-v3-2e-sf',draft=()=>newDraft(id);
test('designer sources all 33 reconciled hulls; initial official quote preserved',()=>{
 assert.equal(designerBases().length,33);assert.equal(quoteDraft(draft()).totalCP,830);
 for(const b of designerBases())assert.equal(quoteDraft(newDraft(b.id)).totalCP,b.cp,b.id);
});
test('editing armour and boxes synchronises mount without changing authoritative hull',()=>{
 const d=draft(),original=verifiedBase(id).hull,m=original.weaponMounts[0],before=JSON.stringify(original);
 d.operations=[{type:'edit-system',id:m.id,field:'armour',value:m.armour+1},{type:'edit-system',id:m.id,field:'boxes',value:m.damageBoxes+2}];
 const {design}=materialiseDraft(d),s=design.scs.systems.find(x=>x.id===m.id),changed=design.weaponMounts.find(x=>x.id===m.id);
 assert.equal(s.armour,m.armour+1);assert.equal(changed.armour,s.armour);assert.equal(changed.damageBoxes,s.boxes);
 assert.equal(s.verified,false);assert.equal(s.damageBoxes,undefined);assert.equal(design.selectable,false);assert.equal(design.automaticCombatReady,false);assert.equal(design.combatPoints,undefined);assert.equal(design.hitCharts,undefined);
 assert.equal(JSON.stringify(original),before);
 const q=quoteDraft(d);assert.equal(q.totalCP,null);assert.ok(q.subtotalCP>830);
});
test('add and replace source weapons; remove and recompute counts',()=>{
 const d=draft(),t=weaponTemplates().find(t=>t.weaponId==='twin-array'),base=verifiedBase(id).hull;
 assert.ok(t);
 d.operations=[{type:'add-mount',templateId:t.id,section:'forward'}];
 let h=materialiseDraft(d).design;assert.equal(h.weaponMounts.length,13);assert.equal(h.weapons.find(w=>w.id==='twin-array').mounts,9);assert.equal(h.weaponMounts.at(-1).arc.verified,false);
 d.operations.push({type:'replace-mount',id:base.weaponMounts[0].id,templateId:t.id,section:'forward'});
 h=materialiseDraft(d).design;assert.equal(h.weapons.find(w=>w.id==='battle-laser').mounts,3);assert.equal(h.weapons.find(w=>w.id==='twin-array').mounts,10);
 d.operations.push({type:'remove-system',id:'draft_mount_0'});
 h=materialiseDraft(d).design;assert.equal(h.weaponMounts.length,12);assert.equal(h.weapons.find(w=>w.id==='twin-array').mounts,9);
 assert.equal(quoteDraft(d).totalCP,null);
});
test('system templates install jump hardware only as incomplete estimate',()=>{
 const b=designerBases().find(x=>x.name==='Mograth Frigate')??designerBases().find(x=>x.id==='centauri-mograth-v2-2e-sf');
 const d=newDraft(b.id),t=systemTemplates().find(s=>s.kind==='jump-engine');assert.ok(t);
 d.operations=[{type:'add-system',templateId:t.id,section:'aft'}];
 const {design}=materialiseDraft(d);assert.ok(design.scs.systems.some(s=>s.kind==='jump-engine'));assert.equal(design.jumpDelay,t.jumpDelay);
 const q=quoteDraft(d);assert.equal(q.totalCP,null);assert.ok(q.issues.some(i=>i.code==='jump-capability'));
});
test('sensor edits update both hull and system rating; unsupported power changes flagged',()=>{
 const d=draft();d.operations=[{type:'edit-system',id:'sensors',field:'iconValue',value:11},{type:'edit-hull',field:'extraPower',value:8}];
 const h=materialiseDraft(d).design;assert.equal(h.sensorStrength,11);assert.equal(h.scs.systems.find(s=>s.id==='sensors').sensorStrength,11);
 assert.ok(quoteDraft(d).issues.some(x=>x.code==='power-change'));
});
test('crew and fighters price against official base; portable draft round trip',()=>{
 const d=draft();d.enhancements=[{rule:'elite_crew'}];d.fighters=[{id:'centauri-sentri-v3-2e-sf',count:12}];
 assert.equal(quoteDraft(d).totalCP,1749);assert.deepEqual(parseDraft(JSON.stringify(d)),d);
 d.fighters[0].count=13;assert.throws(()=>parseDraft(JSON.stringify(d)),/capacity/);
});
test('unapproved new hull estimate never gets a deployable or final total',()=>{
 const d=draft();d.mode='new-hull';const q=quoteDraft(d);assert.equal(q.totalCP,null);assert.ok(q.subtotalCP>0);
});
test('reject forged operations and core removal',()=>{
 const d=draft();d.operations=[{type:'remove-system',id:'reactor'}];assert.throws(()=>materialiseDraft(d),/Core/);
 d.operations=[{type:'edit-hull',field:'combatPoints',value:1}];assert.throws(()=>materialiseDraft(d),/Unknown hull field/);
 d.operations=[{type:'add-mount',templateId:'bad|bad',section:'forward'}];assert.throws(()=>materialiseDraft(d),/published base/);
 d.operations=[{type:'edit-system',id:'sensors',field:'armour',value:-1}];assert.throws(()=>materialiseDraft(d),/Invalid armour/);
});

import {designerRaces,getRaceProfile,raceForHull,requireRaceCapability,designerFighters} from '../technology/race-registry.mjs';
import {quoteShip} from '../valuation/valuation-quote.mjs';
import {buildShipyardSnapshot,shipyardModels} from '../catalogue/shipyard-snapshot.mjs';
import {engineeringReview} from '../engineering/ship-engineering-review.mjs';
test('race profiles isolate references, technology, valuation and approval availability',()=>{
 const c=getRaceProfile('centauri'),m=getRaceProfile('minbari');
 assert.deepEqual(designerRaces().map(r=>r.id),['centauri','minbari','narn']);
 assert.equal(c.valuation.id,'centauri-v0.8');assert.equal(m.valuation.id,'minbari-reference-research-v1');assert.equal(m.approval,null);
 for(const capability of Object.keys(m.capabilities))if(capability==='experimentalCombat')assert.throws(()=>requireRaceCapability(m,capability),/unavailable/);else assert.equal(requireRaceCapability(m,capability),m);
 assert.deepEqual(designerBases('centauri'),designerBases());assert.equal(designerBases('centauri').length,33);
 assert.deepEqual(weaponTemplates('centauri'),weaponTemplates());assert.deepEqual(systemTemplates('centauri'),systemTemplates());
 assert.equal(designerBases('minbari').length,23);for(const list of [weaponTemplates,systemTemplates,shipyardModels])assert.ok(list('minbari').length>0);
 assert.throws(()=>designerBases('unknown'),/Unknown designer race/);
 assert.throws(()=>{c.weaponIds.push('foreign');},TypeError);
 assert.equal(raceForHull({faction:'Centauri'}),c);assert.equal(raceForHull({faction:'Centauri Republic'}),c);
 assert.equal(raceForHull({faction:'Minbari'}),m);
});
test('legacy schema-one drafts and explicit Centauri drafts retain the same quotes and geometry',()=>{
 const d=draft(),legacy=structuredClone(d);delete legacy.raceId;
 assert.equal(d.raceId,'centauri');assert.deepEqual(quoteDraft(legacy),quoteDraft(d));
 const before=buildShipyardSnapshot(legacy),after=buildShipyardSnapshot(d);
 for(const k of ['reference','valuation','geometry','combat','engineering'])assert.deepEqual(before[k],after[k],k);
 assert.ok(designerFighters(materialiseDraft(d).design).length>0);
 assert.deepEqual(parseDraft(JSON.stringify(legacy)),legacy);
});
test('unsupported race and forged donor, valuation, engineering and snapshot requests fail closed',()=>{
 const minbari='minbari-white-star-v3-2e-sf',d=draft(),{design,base}=materialiseDraft(d);
 assert.throws(()=>newDraft(minbari),/No reconciled published base/);
 assert.throws(()=>newDraft(id,'minbari'),/Race mismatch/);
 assert.throws(()=>materialiseDraft({...d,raceId:'minbari'}),/Race mismatch/);
 assert.throws(()=>materialiseDraft({...d,raceId:null}),/Unknown designer race/);
 for(const type of ['add-mount','add-system'])assert.throws(()=>materialiseDraft({...d,operations:[{type,templateId:minbari+'|jammer',section:'forward'}]}),/Race mismatch/);
 for(const mode of ['official','refit','historical-refit','new-hull'])assert.throws(()=>quoteShip({mode,hullId:id,design,raceId:'minbari',changes:{}}),/Race mismatch/);
 const foreign={...design,faction:'Minbari'};
 assert.throws(()=>quoteShip({mode:'new-hull',design:foreign}),/Minbari.*unavailable/);
 assert.throws(()=>quoteShip({mode:'refit',hullId:id,design:foreign}),/Race mismatch/);
 assert.throws(()=>engineeringReview({base,design:foreign,draft:d}),/Race mismatch/);
 assert.throws(()=>buildShipyardSnapshot({...d,raceId:'minbari'}),/Race mismatch/);
 assert.throws(()=>buildShipyardSnapshot(d,minbari),/unavailable/);
});
