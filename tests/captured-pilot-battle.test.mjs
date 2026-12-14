import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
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
test('disabled or willing prisoners do not retaliate; second resisting pilot has distinct occupancy',()=>{
 for(const kind of ['disabled','willing']){
  const {s,c,carrier,link}=fixture();if(kind==='disabled')c.disabled=true;else link.willing=true;
  boardTractorCraft(s,carrier,c.id);assert.equal(c.resistingPilot,undefined);s.turn=3;assert.deepEqual(capturedPilotOptions(s),[]);
 }
 const {s,c,carrier,link}=fixture();boardTractorCraft(s,carrier,c.id);
 const next={...c,id:'c2',status:'deployed'};
 const admission=resistingPilotAdmission(s,carrier,next,link);
 assert.equal(admission.allowed,true);assert.notEqual(admission.pilot.slotId,c.resistingPilot.slotId);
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

test('two committed guns both damage the supporting structure after hangar destruction',()=>{
 const {s,c,carrier}=fixture('minbari-combat-flyer');
 boardTractorCraft(s,carrier,c.id);s.turn=3;s.phase='fire_resolution';
 s.capturedPilotOrders={p2:[{craftId:c.id,gun:1},{craftId:c.id,gun:2}]};
 carrier.private_state.trial.condition.damage.tracks[bay.id].marked=bay.boxes-1;
 let rolls=0;resolveCapturedPilotFire(s,sides=>{rolls++;return sides;});
 const event=s.journal.find(x=>x.type==='captured_pilot_fired');
 assert.equal(rolls,2);assert.equal(event.shots.length,2);
 assert.equal(event.damage,event.shots.reduce((n,x)=>n+x.damage,0));
 assert.equal(event.trace.reduce((n,x)=>n+x.marked,0)+event.unallocated,event.damage);
 assert.equal(c.status,'destroyed');
 assert.equal(c.weaponHistory[1],3);assert.equal(c.weaponHistory[2],3);
});
test('two resisting prisoners can commit separately; both die only after their shared bay is destroyed',()=>{
 const {s,c,carrier,link}=fixture();boardTractorCraft(s,carrier,c.id);
 const c2={...c,id:'c2',status:'deployed',owner_id:'p3',weaponHistory:{}};delete c2.resistingPilot;
 s.shuttles.push(c2);s.tractorLinks.push({...link,targetId:c2.id,beamId:'tractor2'});
 boardTractorCraft(s,carrier,c2.id);s.turn=3;
 assert.deepEqual(capturedPilotOptions(s,'p2').map(x=>x.craftId),['c']);
 assert.deepEqual(capturedPilotOptions(s,'p3').map(x=>x.craftId),['c2']);
 s.capturedPilotOrders={p2:[{craftId:c.id,gun:1}],p3:[{craftId:c2.id,gun:1}]};
 resolveCapturedPilotFire(s,n=>n);
 assert.deepEqual([c.status,c2.status],['destroyed','destroyed']);
 assert.equal(s.journal.find(x=>x.type==='captured_pilot_fired').shots.length,2);
});
test('protected casualty choice is calculated independently for each physical bay',()=>{
 const {s,c,carrier}=fixture();boardTractorCraft(s,carrier,c.id);s.turn=3;
 c.resistingPilot.protectedTurn=3;c.resistingPilot.protectedMark=0;
 const o={bays:[{systemId:bay.id,occupants:[{id:c.id},{id:'other'}],lossRequired:1},{systemId:'unrelated',occupants:[{id:'another'}],lossRequired:1}],lossOptions:[],lossRequired:2};
 assert.throws(()=>validateCapturedPilotLoss(s,carrier,o,[c.id,'another']),/last hangar box/);
 assert.doesNotThrow(()=>validateCapturedPilotLoss(s,carrier,o,['other','another']));
});

test('independent hangar destination binds damage to the actual section and leaves the other bay intact',()=>{
 const {s,c,carrier}=fixture(),forward=h.scs.systems.find(x=>x.kind==='structure'&&x.section==='forward');
 const extra={...bay,id:'hangar_test_forward',section:'forward',boxes:2,iconValue:1};
 const definition=(x,rate)=>({systemId:x.id,section:x.section,capacity:x.boxes,launchRate:rate,shuttles:x.boxes,fighters:0});
 // Test-only registered copy: no new source hull data or activation.
 const custom={...h,id:'custom-test:stage4a-bays',hangar:{...h.hangar,shuttles:bay.boxes+extra.boxes,bays:[definition(bay,bay.iconValue??2),definition(extra,1)]},hangarRate:(bay.iconValue??2)+1,scs:{...h.scs,systems:[...h.scs.systems,extra]}};
 setClientBattleHulls([custom]);
 try{
  carrier.private_state.trial.libraryId=custom.id;carrier.private_state.trial.condition=newCondition(custom.id);
  const options=tractorCaptureOptions(s,carrier);
  assert.ok(options[0].pilotBayIds.includes(extra.id));
  assert.throws(()=>boardTractorCraft(s,carrier,c.id,'nonexistent'),/operational physical hangar/);
  boardTractorCraft(s,carrier,c.id,extra.id);
  assert.equal(c.hangarBayId,extra.id);assert.equal(c.resistingPilot.structureId,forward.id);
  s.turn=3;s.capturedPilotOrders={p2:[{craftId:c.id,gun:1}]};
  resolveCapturedPilotFire(s,n=>n);
  const d=carrier.private_state.trial.condition.damage;
  assert.equal(d.tracks[extra.id].marked,extra.boxes);assert.equal(d.tracks[bay.id].marked,0);
  assert.ok(d.tracks[forward.id].marked>0);assert.equal(d.tracks[structure.id].marked,0);
 }finally{setClientBattleHulls([]);}
});

import {newFighterFlight,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {tractorFighterTargets,detachTractorFighter,fighterCaptureId} from '../shared/fighter-tractor-capture.mjs';
import {moveTractorFollower} from '../shared/battle-tractors.mjs';
import {carrierBayGroups} from '../shared/carrier-bay-operations.mjs';
import {bayFits} from '../shared/hangar-bays.mjs';
test('individual tractor target is one airframe, preserving damage, ammunition and shared history',()=>{
 const {s,carrier,link}=fixture(),id='centauri-sentri-v3-2e-sf';
 const f={...newFighterFlight(id,3),id:'flight',label:'Sentri',kind:'fighter-flight',owner_id:'p2',status:'deployed',q:4,r:4,facing:1,speed:0,weaponHistory:{primary:1},lastWeaponTurn:1,movement:{turn:2,spent:2,remaining:0}};
 f.fighters[1].damage=1;f.fighters[1].ammunition={test:2};s.fighterFlights=[f];s.shuttles=[];s.tractorLinks=[];
 const before=structuredClone(f),choices=tractorFighterTargets(s);
 assert.equal(choices.length,3);assert.deepEqual(f,before);
 const c=detachTractorFighter(s,choices.find(x=>x.id===fighterCaptureId(f.id,2)));
 assert.deepEqual(c.fighters,[before.fighters[1]]);assert.deepEqual(c.weaponHistory,before.weaponHistory);
 assert.deepEqual(fighterFlightStatus(f).activeSlots,[1,3]);assert.equal(c.tractorHeld,true);
 assert.equal(tractorFighterTargets(s).length,2);
 s.tractorLinks=[{...link,targetId:c.id,attachedTurn:2}];
 assert.deepEqual(tractorCaptureOptions(s,carrier),[]);
 s.turn=3;const previous=structuredClone(carrier);carrier.q=5;
 moveTractorFollower(s,previous,carrier);assert.equal(c.q,5);assert.equal(c.movement.remaining,0);assert.equal(f.q,4);
 assert.equal(tractorCaptureOptions(s,carrier)[0].fighter,true);
 boardTractorCraft(s,carrier,c.id);assert.equal(c.status,'captured');assert.equal(c.tractorHeld,undefined);assert.equal(c.owner_id,'p2');
 assert.equal(carrierBayGroups(s,carrier).find(g=>g.id===c.id).craft[0].kind,'prisoner');
 assert.equal(s.tractorLinks.length,0);assert.equal(capturedPilotOptions(s,'p2').length,0);
 s.turn=4;const options=capturedPilotOptions(s,'p2');
 assert.equal(options[0].craftId,c.id);assert.deepEqual(capturedPilotOptions(s,'p1'),[]);
 assert.throws(()=>validateCapturedPilotOrders(s,'p1',[{craftId:c.id,gun:'primary'}]));
 s.capturedPilotOrders={p2:validateCapturedPilotOrders(s,'p2',[{craftId:c.id,gun:'primary'}])};
 resolveCapturedPilotFire(s,n=>n);
 const event=s.journal.find(x=>x.type==='captured_pilot_fired');
 assert.ok(event.damage>0);assert.equal(c.weaponHistory.primary,4);assert.equal(c.status,'destroyed');
 assert.deepEqual(f.fighters,[before.fighters[0],before.fighters[2]]);
});
test('a foreign captured fighter occupies one ordinary box, not a cargo or external shuttle track',()=>{
 const captive={id:'p',kind:'prisoner'},b={capacity:1,printedCapacity:1,fighters:1};
 assert.equal(bayFits({},b,[captive]),true);
 assert.equal(bayFits({},{capacity:1,cargoFlyers:1},[captive]),false);
 assert.equal(bayFits({},{capacity:1,shuttles:1,externalShuttleTracks:1},[captive]),false);
 assert.equal(bayFits({},b,[captive,{...captive,id:'q'}]),false);
});
