import test from 'node:test';
import assert from 'node:assert/strict';
import {telepathCost,newTelepathState,telepathAttack,updateTelepathLock,telepathTargetEffects,telepathControl,telepathReducedMovement,effectivePsi} from '../shared/telepathic-attacks.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
const A='vorlon-assault-fighter-v2-2e-sf2';
const source={id:'a',owner_id:'p1',q:0,r:0,facing:1,status:'deployed'},target={id:'b',owner_id:'p2',q:8,r:0,facing:4};
const config={kind:'vorlon',rating:15,location:'cockpit'},profile={integratedPilot:true,telepathyCompatible:true,pilotPsi:3};
const attack=(state,turn,roll,extra={})=>telepathAttack({state,source,target,targetProfile:profile,turn,phase:'telepathic_attacks',actorId:'p1',scenarioAuthorised:true,roll,...extra});
test('purchase restricted to approved Primordial individual fighters, P15 at guideline 750 CP',()=>{
 const h=hullProfile('vorlon-light-carrier-v2-2e-sf'),opts={stagedAssault:true,telepathSlots:[2],firstOneEra:'primordial',scenarioTelepaths:true};
 const p=fighterPurchase(h,{[A]:2},{},opts);
 assert.equal(p.points,1340);assert.equal(p.hangarBoxes,4);assert.equal(p.flights[0].telepath,undefined);assert.equal(p.flights[1].telepath.rating,15);
 assert.throws(()=>fighterPurchase(h,{[A]:2},{},{...opts,firstOneEra:'ancient'}));
 assert.throws(()=>fighterPurchase(h,{[A]:2},{},{...opts,scenarioTelepaths:false}));
 assert.throws(()=>fighterPurchase(h,{[A]:2},{},{...opts,telepathSlots:[3]}));
 assert.throws(()=>fighterPurchase(h,{[A]:2},{},{...opts,telepathSlots:[1,1]}));
 assert.throws(()=>telepathCost(15,{scenarioAuthorised:true}));
});
test('psi resistance, range, sight, native Shadow immunity and timing',()=>{
 const n=newTelepathState(config);assert.equal(effectivePsi(n,profile),12);assert.equal(effectivePsi(n,{...profile,nativeShadowCPU:true}),0);assert.equal(effectivePsi(n,{...profile,pilotPsi:15}),0);
 assert.throws(()=>attack(n,1,1,{phase:'movement'}));assert.throws(()=>attack(n,1,1,{actorId:'p2'}));
 assert.throws(()=>attack(n,1,1,{target:{...target,q:25}}));assert.throws(()=>attack(n,1,1,{source:{...source,facing:4}}));
 assert.throws(()=>attack(n,1,1,{targetProfile:{...profile,nativeShadowCPU:true}}));
 const a=attack(n,1,12);assert.equal(a.result.hit,true);assert.equal(a.state.lock.psi,12);
 assert.throws(()=>attack(a.state,1,1));
});
test('maintenance decreases threshold only; failed roll releases and applies exhaustion',()=>{
 let n=attack(newTelepathState(config),1,12).state;
 let a=attack(n,2,11);assert.equal(a.result.threshold,11);assert.equal(a.state.lock.psi,12);
 n=attack(a.state,3,11).state;assert.equal(n.lock,null);assert.equal(n.nextAttemptTurn,7);
 assert.deepEqual(telepathControl(n,3),{autonomous:true,straightLineOnly:true});assert.equal(telepathControl(n,4).autonomous,false);
 assert.throws(()=>attack(n,6,1));assert.ok(attack(n,7,1).result.hit);
 const failed=attack(newTelepathState(config),1,20).state;assert.equal(failed.nextAttemptTurn,3);
});
test('lock effects and different timing of LOS break versus cockpit damage',()=>{
 const n=attack(newTelepathState(config),1,1).state,e=telepathTargetEffects(n,'b',1);
 assert.deepEqual(telepathReducedMovement({speed:7,freeThrust:20},e),{speed:0,freeThrust:8,haltRotation:true});
 assert.equal(e.fighterInitiativePenalty,4);assert.ok(e.weaponsBlocked&&e.hangarBlocked&&e.driveBlocked&&e.dockingEscapeBlocked&&e.diffuserBleedBlocked&&e.weaponChargingContinues);
 const lost=updateTelepathLock({state:n,source,target:{...target,q:-8},turn:1});const l=telepathTargetEffects(lost,'b',1);assert.equal(l.speedLoss,12);assert.equal(l.weaponsBlocked,false);assert.equal(telepathTargetEffects(lost,'b',2).speedLoss,0);
 const damaged=updateTelepathLock({state:n,source,target,turn:1,locationDamaged:true});assert.equal(damaged.status,'disabled');assert.equal(telepathTargetEffects(damaged,'b',1).weaponsBlocked,true);assert.equal(telepathTargetEffects(damaged,'b',2).weaponsBlocked,false);
 assert.throws(()=>attack(damaged,10,1));
 assert.equal(updateTelepathLock({state:n,source,target,turn:1,locationDestroyed:true}).status,'killed');
});
