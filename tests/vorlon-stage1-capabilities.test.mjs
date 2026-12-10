import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewedModernVorlonProfile,reviewedVorlonCapacitorProfile,createVorlonPower,beginVorlonPower,beforeVorlonMovement,capacitorCharge} from '../shared/vorlon-power.mjs';
import {modernProfiles,planVorlonFire} from '../shared/vorlon-modern-weapons.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
const original=JSON.parse(fs.readFileSync(new URL('../ship-imports/vorlon-battle-destroyer-v2-2e-sf/ship.json',import.meta.url)));
const light=JSON.parse(fs.readFileSync(new URL('../ship-imports/vorlon-light-cruiser-v2-2e-sf/ship.json',import.meta.url)));
function fixture(){
 const h=structuredClone(original);
 delete h.vorlonWeaponProfile;
 h.vorlonModernArmament={lightningProngs:2,lightningInterceptable:true,discharge:true};
 h.sourceMechanics.push({id:'vorlon-modern-armament',kind:'mechanic',description:'Synthetic capability test only',sourceReference:'2E Compendium pp89–90'});
 return h;
}
test('existing source cards retain identical behaviour through common card factory',()=>{
 const h=fixture();
 assert.deepEqual(modernProfiles(h),modernProfiles(original));
 assert.deepEqual(modernProfiles({...h,vorlonModernArmament:{lightningProngs:4,lightningInterceptable:false,discharge:false}}),modernProfiles(light));
});
test('new source-reviewed configuration is not pinned to ship identity or capacitor dimensions',()=>{
 const h=fixture();assert.equal(validateShipSchema(h).valid,true);
 assert.equal(reviewedModernVorlonProfile(h),true);
 assert.deepEqual(shipCapabilityReport(h).activation.blockers,[]);
 const novel=structuredClone(h);novel.id='vorlon-synthetic-test';
 for(const k of ['modelUrl','modelFormat','modelConfig','reuseModel'])delete novel[k];novel.modelDeferred=true;novel.source.sha256='a'.repeat(64);
 novel.scs.systems.find(s=>s.kind==='capacitor').rechargeRate=7;
 novel.scs.source.sha256=novel.source.sha256;novel.damageDiagram.sourceSha256=novel.source.sha256;
 assert.equal(reviewedModernVorlonProfile(novel),true);
 assert.equal(reviewedVorlonCapacitorProfile(novel),true);
 assert.deepEqual(shipCapabilityReport(novel).activation.blockers,[]);
 assert.ok(shipCapabilityReport({...novel,selectable:true,automaticCombatReady:true}).activation.blockers.length>0,'Cannot activate without reviewed receipt');
 assert.equal(novel.selectable,false);
});
test('discharge-only card family and independent boosted shots use same capacitor ledger',()=>{
 const h=fixture();h.vorlonModernArmament={lightningProngs:0,discharge:true};
 const removed=new Set(h.weaponMounts.filter(m=>m.weaponId==='lightning-cannon').map(m=>m.id));
 h.weaponMounts=h.weaponMounts.filter(m=>!removed.has(m.id));
 h.weapons=h.weapons.filter(w=>w.id==='discharge-gun');
 h.scs.systems=h.scs.systems.filter(s=>!removed.has(s.id));
 assert.equal(reviewedModernVorlonProfile(h),true);
 const p=modernProfiles(h);assert.equal(p.lightning,undefined);
 const cap=h.scs.systems.find(s=>s.kind==='capacitor');
 const t={condition:{damage:{tracks:{[cap.id]:{marked:0}}}},vorlonPower:beforeVorlonMovement(beginVorlonPower(createVorlonPower(h,{[cap.id]:cap.boxes}),1),1)};
 const order=(n,level)=>({id:'shot'+n,kind:'discharge',role:'offensive',mountId:h.weaponMounts[0].id,mode:'Raking',powerLevel:level,targetId:'target',order:n});
 const result=planVorlonFire({hull:h,trial:t,turn:1,orders:[order(1,1),order(2,2),order(3,3)],profiles:p,eligibleMounts:()=>true});
 assert.deepEqual(result.shots.map(x=>x.power),[2,4,6]);
 assert.equal(capacitorCharge(result.ledger),cap.boxes-12);
 assert.throws(()=>planVorlonFire({hull:h,trial:t,turn:1,orders:[1,2,3,4,5].map(n=>order(n,1)),profiles:p,eligibleMounts:()=>true}),/four shots/);
});
test('unsupported or conflicting capabilities fail closed',()=>{
 for(const patch of [{vorlonWeaponProfile:'battleDestroyer'},{vorlonModernArmament:{lightningProngs:4,lightningInterceptable:true,discharge:true}},{vorlonModernArmament:{lightningProngs:2,discharge:true}},{hangar:{fighters:6,shuttles:2}},{class:'enormous'},{sourceMechanics:[]},{source:{sha256:'0'.repeat(64)}}]){
  assert.equal(reviewedModernVorlonProfile({...fixture(),...patch}),false);
 }
 const h=fixture();h.scs.systems.push({...h.scs.systems.find(s=>s.kind==='capacitor'),id:'cap2'});assert.equal(reviewedModernVorlonProfile(h),false);
});
