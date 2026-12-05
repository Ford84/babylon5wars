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
