import test from 'node:test';import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {advancedTurnPlan} from '../shared/advanced-movement.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {initialiseAdvancedState,prepareShipPower} from '../shared/advanced-ship-state.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
const specs=[
 ['earth-tethys-laser-boat-v2-2e-sf',400,8,177,8,5,0,1,3,1,2,0,'Common'],
 ['earth-tethys-police-leader-v2-2e-sf',390,8,182,8,6,2,1,3,1,2,0,'Uncommon'],
 ['earth-artemis-escort-frigate-v2-2e-sf',650,12,312,8,6,3,2,3,2,3,0,'Uncommon'],
 ['earth-hyperion-rail-cruiser-v2-2e-sf',725,14,524,7,6,0,1,1,1,1,6,'Rare'],
 ['earth-cronos-attack-frigate-v2-2e-sf2',800,15,379,9,8,0,2,3,2,3,0,undefined]
];
test('five exact source-reviewed records and fingerprints are selectable; original nine remain available',async()=>{
 for(const [id,cp,mounts,cells,thrust,sensors,extra,,,,,fighters,deployment] of specs){const h=hullProfile(id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[],id);assert.deepEqual([h.combatPoints,h.weaponMounts.length,h.scs.systems.reduce((n,s)=>n+s.boxes,0),h.hangar.fighters,h.hangar.shuttles,h.deployment],[cp,mounts,cells,fighters,2,deployment]);const e=effectiveCondition({libraryId:id,condition:newCondition(id)},1);assert.deepEqual([e.freeThrust,e.sensorStrength],[thrust,sensors]);}
 for(const id of ['artemis-v2','hermes-v2','hyperion-v3','nova-v3','olympus-v3','omega-v3','oracle-v2','orestes-v2','tethys-v2'])assert.equal(hullProfile('earth-'+id+'-2e-sf').selectable,true);
});
test('actual variant movement at speeds 0–20 and source extra power',()=>{
 for(const [id,,,,,,extra,cn,cd,dn,dd] of specs){const h=hullProfile(id);for(let speed=0;speed<=20;speed++){const p=advancedTurnPlan({speed,facing:0,motionFacing:0},{direction:1},h);assert.equal(p.cost,Math.max(1,Math.ceil(speed*cn/cd)),id);assert.equal(p.delay,Math.ceil(speed*dn/dd),id);}const t={libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(h)};const power=prepareShipPower({hull:h,trial:t,turn:1});assert.equal(power.allocation.unusedPower,extra,id);assert.equal(power.allocation.reactorShutdown,false,id);assert.deepEqual(thrusterGroups(id).port,['port_thrust']);assert.deepEqual(thrusterGroups(id).starboard,['starboard_thrust']);}
});
test('printed hit chart routing and carrier restrictions are preserved on actual variant hulls',()=>{
 const a=specs[2][0],r=specs[3][0],c=specs[4][0];assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:19,primaryRoll:8,libraryId:a}).candidates,['w_03','w_04']);assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:6,libraryId:r}).candidates,['w_01']);assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:7,libraryId:c}).candidates,['w_04','w_05']);assert.equal(hullProfile(r).weapons.find(w=>w.id==='railgun').mounts,5);assert.equal(hullProfile(c).weapons.find(w=>w.id==='interceptor-mk-ii').mounts,4);assert.equal(fighterPurchase(hullProfile(r),{'earth-starfury-v3-2e-sf':1}).count,6);assert.throws(()=>fighterPurchase(hullProfile(r),{'earth-thunderbolt-v3-2e-sf':1}));assert.equal(hullProfile(c).jumpDelay,null);
});
