import test from 'node:test';import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES} from "../shared/imported-ships.mjs";
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {newCondition,effectiveCondition,systemPowerForHull} from '../shared/ship-condition.mjs';
import {advancedTurnPlan} from '../shared/advanced-movement.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {fighterPurchase,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {weaponForMode} from '../shared/weapon-mode-profile.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {initialiseAdvancedState,prepareShipPower} from '../shared/advanced-ship-state.mjs';
import {interceptorWebForAttack} from '../shared/advanced-defences.mjs';
import {jumpDeactivationStatus} from '../shared/jump-power.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {missileMagazineMarkers,validateMissileMagazineTracks} from '../shared/missile-magazine-tracks.mjs';
const specs=[['hyperion',3,705,16,529,7,6,6,2],['oracle',2,600,13,486,8,10,0,4],['nova',3,1350,22,691,6,8,24,2],['omega',3,925,24,639,8,8,24,2],['orestes',2,650,14,495,5,6,12,2]];
const id=n=>`earth-${n}-v${specs.find(x=>x[0]===n)[1]}-2e-sf`;
const h=n=>hullProfile(id(n));const t=n=>({libraryId:id(n),condition:newCondition(id(n))});
const aurora='earth-starfury-v3-2e-sf',tb='earth-thunderbolt-v3-2e-sf';
test('all five capital source-reviewed records register and preserve original statistics and approval fingerprints',async()=>{
 for(const id of ['artemis-v2','hermes-v2','hyperion-v3','nova-v3','olympus-v3','omega-v3','oracle-v2','orestes-v2','tethys-v2'])assert.ok(listBuiltinShips().some(x=>x.id==='earth-'+id+'-2e-sf'&&x.faction==='Earth Alliance'&&x.selectable),id);
 for(const [n,v,cp,mounts,cells,thrust,sensors,fighters,shuttles] of specs){const r=h(n);assert.equal(getBuiltinShip(r.id).automaticCombatReady,true);assert.equal(r.activationEvidence.approvalMode,'source-reviewed');assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===r.id)),[],r.id);assert.deepEqual([r.combatPoints,r.weaponMounts.length,r.scs.systems.reduce((a,s)=>a+s.boxes,0),r.hangar.fighters,r.hangar.shuttles],[cp,mounts,cells,fighters,shuttles]);const e=effectiveCondition(t(n),1);assert.deepEqual([e.freeThrust,e.sensorStrength],[thrust,sensors]);assert.equal(e.shipDestroyed,false);}
});
test('actual hull movement and power at speeds 0–20 including Nova four-thirds delay',()=>{
 for(const [n] of specs){const r=h(n);for(let speed=0;speed<=20;speed++){const p=advancedTurnPlan({speed,facing:0,motionFacing:0},{direction:1},r);assert.equal(p.cost,Math.max(1,speed),n);assert.equal(p.delay,n==='nova'?Math.ceil(speed*4/3):speed,n);}const state=t(n);state.advancedSystems=initialiseAdvancedState(r);const power=prepareShipPower({hull:r,trial:state,turn:1});assert.equal(power.allocation.reactorShutdown,false,n);assert.equal(power.allocation.unusedPower,0,n);assert.deepEqual(thrusterGroups(r.id).port,['port_thrust']);assert.deepEqual(thrusterGroups(r.id).starboard,['starboard_thrust']);}
 assert.equal(effectiveCondition(t('orestes'),1).thrusterRatings.main_thrust_centre,5);
});
test('carrier limits, Thunderbolt restrictions, and 33% deployment are enforced on imported records',()=>{
 for(const [n,,,,,,,fighters] of specs){const r=h(n);assert.equal(fighterPurchase(r,fighters?{[aurora]:fighters/6}:{}).count,fighters);assert.throws(()=>fighterPurchase(r,{[aurora]:fighters/6+1}));}
 for(const n of ['nova','hyperion'])assert.throws(()=>fighterPurchase(h(n),{[tb]:1}));
 assert.equal(fighterPurchase(h('omega'),{[tb]:1}).count,6);
 for(const n of ['nova','oracle']){const e={ownerId:'p',catalogId:id(n)};assert.equal(fleetDeploymentLimits([e], [{user_id:'p'}]),true);assert.throws(()=>fleetDeploymentLimits([e,e],[{user_id:'p'}]),/Limited Deployment/);}
});
test('Nova hybrid weapon cards preserve one physical mount and correct per-mode readiness',()=>{const r=h('nova'),mounts=r.weaponMounts.filter(m=>m.weaponId==='laser-pulse-array');assert.equal(mounts.length,18);const card=r.weapons.find(x=>x.id==='laser-pulse-array');assert.equal(weaponForMode(card,'Raking').powerRequired,5);assert.equal(weaponForMode(card,'Pulse').powerRequired,5);const history={lastFiredTurn:1,lastActivatedTurn:1};assert.equal(rateReadiness({weapon:card,history,turn:3,order:{mode:'Pulse'}}).ready,true);assert.equal(rateReadiness({weapon:card,history,turn:3,order:{mode:'Raking'}}).ready,false);});
test('Omega and Hyperion interceptor generation, correct base defence and sustained mount allocation',()=>{for(const [n,modifier,expected] of [['omega',-4,16],['hyperion',-3,14]]){const r=h(n),trial=t(n);const target={id:'defender',q:0,r:0,facing:0,private_state:{trial}};const attacker={id:'attacker',q:1,r:0,facing:3};assert.equal(r.defence.forward,expected);assert.equal(interceptorWebForAttack({attacker,target,turn:1,hull:r}),modifier);assert.equal(Object.keys(initialiseAdvancedState(r).sustained).length,4);const all=r.weaponMounts.filter(m=>m.weaponId.startsWith('interceptor-')).map(m=>m.id);trial.powerAllocation={turn:1,deactivated:all};assert.equal(interceptorWebForAttack({attacker,target,turn:1,hull:r}),0);}});
test('Oracle independent sensor and missile tracks and Orestes primary weapon routing/no jump',()=>{const r=h('oracle'),trial=t('oracle');assert.equal(r.elint,true);assert.deepEqual(validateMissileMagazineTracks(r),[]);const launchers=initialiseBallisticLaunchers(r);assert.equal(launchers.w_13.stored,20);launchers.w_13.stored=17;assert.equal(missileMagazineMarkers(r,launchers).filter(x=>x.marked).length,3);assert.deepEqual(missileMagazineMarkers(r,undefined),[]);trial.condition.damage.tracks.sensors_forward.marked=10;assert.equal(effectiveCondition(trial,1).sensorStrength,6);assert.equal(systemPowerForHull(r.id).sensors_forward,2);assert.equal(systemPowerForHull(r.id).sensors,3);const o=h('orestes');assert.equal(o.jumpDelay,null);assert.equal(jumpDeactivationStatus(o,t('orestes')).reason,'No Jump Engine');assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:20,primaryRoll:10,libraryId:o.id}).candidates,['w_11','w_12']);assert.equal(o.weapons.find(w=>w.id==='railgun').behaviour.armourMode,'ignore');});
