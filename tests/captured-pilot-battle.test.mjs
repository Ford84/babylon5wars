import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {capturedPilotOptions,validateCapturedPilotOrders,resolveCapturedPilotFire,resistingPilotAdmission,validateCapturedPilotLoss} from '../shared/captured-pilot-battle.mjs';
import {tractorCaptureOptions,boardTractorCraft} from '../shared/battle-tractors.mjs';
import {applyCapturedHangarDamage} from '../shared/vorchan-damage.mjs';
import {PHASE_ACTORS} from '../shared/battle-phase-actors.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB,newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
const h=hullProfile(LIB.id);
function fixture(type='centauri-larisi-assault-shuttle'){
 const carrier={id:'host',label:'Host',owner_id:'p1',q:4,r:4,speed:0,facing:1,private_state:{trial:{...newVorchanTrialState('host','p1',4,4,1),libraryId:h.id,condition:newCondition(h.id)}}};
 const c={id:'c',label:'Prisoner',owner_id:'p2',kind:'shuttle',craftType:type,damage:0,status:'deployed',q:4,r:4,speed:0,facing:1,weaponHistory:{}};
 const link={sourceId:'host',targetId:'c',beamId:'tractor',kind:'capture',attachedTurn:1,requiredPower:1,allocatedPower:1,willing:false};
 const s={turn:2,phase:'hangar',ships:[carrier],shuttles:[c],tractorLinks:[link],journal:[],fighterOrders:{}};
 return {s,c,carrier,link};
}
const bay=h.scs.systems.find(x=>x.kind==='hangar'),structure=h.scs.systems.find(x=>x.kind==='structure'&&x.section===bay.section);
test('resisting pilot uses next-turn small-craft orders, exact owner and no duplicate gun',()=>{
 const {s,c,carrier}=fixture();
 assert.equal(tractorCaptureOptions(s,carrier)[0].resistingPilot,true);
 boardTractorCraft(s,carrier,c.id);assert.equal(c.status,'captured');assert.equal(c.resistingPilot.hangarId,bay.id);assert.deepEqual(capturedPilotOptions(s,'p2'),[]);
 s.turn=3;s.phase='fighter_orders';
 assert.deepEqual(PHASE_ACTORS.fighter_orders(s),['p2']);
 assert.deepEqual(capturedPilotOptions(s,'p1'),[]);
 const o={craftId:c.id,gun:1};
 assert.deepEqual(validateCapturedPilotOrders(s,'p2',[o]),[o]);assert.throws(()=>validateCapturedPilotOrders(s,'p1',[o]));assert.throws(()=>validateCapturedPilotOrders(s,'p2',[o,o]));assert.throws(()=>validateCapturedPilotOrders(s,'p2',[{...o,gun:99}]));
});
test('disabled or willing prisoners do not retaliate; second resisting pilot fails closed',()=>{
 for(const kind of ['disabled','willing']){
  const {s,c,carrier,link}=fixture();if(kind==='disabled')c.disabled=true;else link.willing=true;
  boardTractorCraft(s,carrier,c.id);assert.equal(c.resistingPilot,undefined);s.turn=3;assert.deepEqual(capturedPilotOptions(s),[]);
 }
 const {s,c,carrier,link}=fixture();boardTractorCraft(s,carrier,c.id);
 assert.equal(resistingPilotAdmission(s,carrier,{...c,id:'c2',status:'deployed'},link).allowed,false);
});
test('unarmoured internal damage hits hangar, then only its supporting structure, with critical candidates',()=>{
 const state=newCondition(h.id).damage;state.tracks[bay.id].marked=bay.boxes-1;
 const r=applyCapturedHangarDamage(state,bay.id,structure.id,4);
 assert.equal(r.state.tracks[bay.id].marked,bay.boxes);assert.equal(r.state.tracks[structure.id].marked,3);assert.deepEqual(r.trace.map(x=>x.armour),[0,0]);assert.ok(r.state.criticalCandidates.includes(bay.id));assert.equal(state.tracks[bay.id].marked,bay.boxes-1);
});
test('committed internal fire rolls normal damage only, destroys captive last, is idempotent',()=>{
 const {s,c,carrier}=fixture();boardTractorCraft(s,carrier,c.id);s.turn=3;s.phase='fire_resolution';s.capturedPilotOrders={p2:[{craftId:c.id,gun:1}]};
 carrier.private_state.trial.condition.damage.tracks[bay.id].marked=bay.boxes-1;
 let rolls=0;resolveCapturedPilotFire(s,sides=>{assert.equal(sides,6);rolls++;return 6;});
 assert.equal(c.status,'destroyed');assert.equal(carrier.private_state.trial.condition.damage.tracks[bay.id].marked,bay.boxes);
 assert.ok(carrier.private_state.trial.condition.damage.tracks[structure.id].marked>0);assert.equal(rolls,1);
 const snapshot=structuredClone(s);resolveCapturedPilotFire(s,()=>{throw Error('Duplicate roll')});assert.deepEqual(s,snapshot);
});
test('internal damage casualty selection preserves a live captive last box',()=>{
 const {s,c,carrier}=fixture();boardTractorCraft(s,carrier,c.id);s.turn=3;
 c.resistingPilot.protectedTurn=3;c.resistingPilot.protectedMark=0;
 const o={lossOptions:[{id:c.id},{id:'other'}],lossRequired:1};
 assert.throws(()=>validateCapturedPilotLoss(s,carrier,o,[c.id]),/last hangar box/);
 assert.doesNotThrow(()=>validateCapturedPilotLoss(s,carrier,o,['other']));
});
