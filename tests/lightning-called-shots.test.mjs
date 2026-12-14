import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {baseCalledShotOptions,verifyBaseCalledShot} from '../shared/weapon-targeting.mjs';
import {ordinaryCalledSystemEligible,lightningCalledAspects,baseCalledSystemLocation,systemDamageCapacity} from '../shared/starbase-rules.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {applyBeamPart} from '../shared/beam-damage.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';

const attackerHull=hullProfile(LIB.id),weapon=attackerHull.weapons.find(w=>w.id===attackerHull.weaponMounts.find(m=>m.id==='twin_nose_port').weaponId);
const hulls=HULL_PROFILES.filter(h=>h.selectable&&h.automaticCombatReady&&h.faction==='Vorlon Empire'&&h.weaponMounts.some(m=>m.weaponId==='lightning-cannon'));
const battleDestroyer=hullProfile('vorlon-battle-destroyer-v2-2e-sf');
const positions={forward:[1,0],port:[1,-1],starboard:[0,1],aft:[-1,0]};
const ship=(h,damage,rolled=false)=>({id:'b',q:0,r:0,facing:1,public_state:{libraryId:h.id,damage,...(rolled?{rolled:true}:{})}});
const attacker=aspect=>({id:'a',q:positions[aspect][0],r:positions[aspect][1],facing:4,public_state:{libraryId:LIB.id}});
const options=(h,aspect,damage=initialVorchanDamage(h.id),extra={})=>baseCalledShotOptions({shooter:attacker(aspect),target:ship(h,damage),weapon,mode:'Standard',...extra});
const prongs=h=>h.weaponMounts.filter(m=>m.weaponId==='lightning-cannon');
const order=m=>({section:m.section,systemId:m.id});
test('all seven registered Cannon hulls expose only their physical prongs from front or mounting side',()=>{
 assert.ok(hulls.length>=7);
 for(const h of hulls){
  const mounts=prongs(h),ids=aspect=>options(h,aspect).map(o=>o.systemId).sort();
  assert.deepEqual(ids('forward'),mounts.map(m=>m.id).sort(),h.id);
  for(const side of ['port','starboard'])assert.deepEqual(ids(side),mounts.filter(m=>m.attachedSections.includes(side)).map(m=>m.id).sort(),h.id+': '+side);
  assert.deepEqual(ids('aft'),[],h.id);
  for(const m of mounts){const s=h.scs.systems.find(s=>s.id===m.id);assert.deepEqual(lightningCalledAspects(h,s),m.attachedSections);assert.equal(ordinaryCalledSystemEligible(h,s),true);}
 }
});
test('called declaration has -8, correct side, mode restrictions, and uses rolled private geometry on replay',()=>{
 const h=battleDestroyer,m=prongs(h).find(m=>m.attachedSections.includes('port')),damage=initialVorchanDamage(h.id);
 const args={shooter:attacker('port'),target:ship(h,damage),weapon,mode:'Standard',calledShot:order(m)};
 assert.equal(verifyBaseCalledShot(args).hitModifier,-8);
 assert.throws(()=>verifyBaseCalledShot({...args,shooter:attacker('starboard')}),/Called shot/);
 assert.throws(()=>verifyBaseCalledShot({...args,calledShot:{section:'port',systemId:m.id}}),/Called shot/);
 for(const mode of ['Raking','Piercing','Flash','Sustained'])assert.deepEqual(options(h,'port',damage,{mode}),[]);
 const rolled={...ship(h,damage),private_state:{trial:{libraryId:h.id,movement:{state:{rolled:true}},condition:{damage}}}};
 const rolledArgs={...args,target:rolled,shooter:attacker('starboard')};
 assert.equal(verifyBaseCalledShot(rolledArgs).systemId,m.id);
 damage.tracks[m.id].marked=systemDamageCapacity(h,h.scs.systems.find(s=>s.id===m.id));
 assert.throws(()=>verifyBaseCalledShot(rolledArgs),/Called shot/);
 assert.equal(verifyBaseCalledShot({...rolledArgs,allowDestroyed:true}).systemId,m.id);
 assert.equal(baseCalledSystemLocation(h,damage,order(m)),null);
});
test('live prong remains a valid direct hit when forward structure is lost; physical damage not a duplicate side track',()=>{
 const h=battleDestroyer,m=prongs(h).find(m=>m.attachedSections.includes('port')),damage=initialVorchanDamage(h.id),s=h.scs.systems.find(s=>s.id===m.id);
 damage.sectionsLost=['forward'];const forward=h.scs.systems.find(s=>s.id==='forward_structure');damage.tracks[forward.id].marked=systemDamageCapacity(h,forward);
 assert.ok(options(h,'port',damage).some(o=>o.systemId===m.id));
 const loc=baseCalledSystemLocation(h,damage,order(m));assert.equal(loc.section,'forward');assert.equal(loc.systemId,m.id);
 const result=applyVorchanStandardVolley({state:damage,damage:10,incoming:'port',linkedLocation:loc,weaponOrigin:'first-one',weaponCategory:'particle',turn:1});
 assert.equal(result.requiresChoice,false);assert.equal(result.trace[0].systemId,m.id);assert.equal(result.state.tracks[m.id].marked,10-s.armour);
 const pulse=applyBeamPart({state:damage,damage:{pulse:true,weaponOrigin:'first-one',weaponCategory:'particle'},part:{damage:10},location:{systemChoice:m.id},incoming:'port',linkedLocation:loc,turn:1});
 assert.deepEqual(pulse.state.tracks,result.state.tracks);
 assert.equal(baseCalledSystemLocation(h,{...damage,sectionsLost:['forward','port']},order(m)),null);
});
test('Shadow systems, Planet-Cracker and unrelated Vorlon weapons do not gain called-shot eligibility',()=>{
 for(const id of ['shadow-cruiser-v2-2e-sf','vorlon-planet-killer-v2-2e-sf','vorlon-strike-cruiser-v1-2e-wa']){
  const h=hullProfile(id);assert.ok(h,id);assert.deepEqual(options(h,'forward'),[],id);
 }
 const h=battleDestroyer;for(const s of h.scs.systems.filter(s=>!prongs(h).some(m=>m.id===s.id)))assert.equal(ordinaryCalledSystemEligible(h,s),false,s.id);
});
