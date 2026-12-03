import test from 'node:test';
import assert from 'node:assert/strict';
import {currentCraftTractorThrust,tractorVelocityDifference,combinedTowingHull} from '../shared/battle-tractors.mjs';
import {newShuttleMovement,moveShuttle,newFighterMovement} from '../shared/vorchan-operations.mjs';
import {tractorPowerRequired} from '../shared/tractor-beams.mjs';
import {reactorDestroysHull,reactorOverloadAllowed} from '../shared/reactor-survival.mjs';
import {prepareShipPower,initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {readFileSync} from 'node:fs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
const raw=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url))),hull={...raw,weapons:raw.weapons.map(w=>weaponRecord(w.id))};
const flyer={id:'f',kind:'shuttle',q:4,r:4,speed:2,facing:1,motionFacing:1,stats:{thrust:10,boxes:16},status:'deployed'};
test('actual Flyer thrust is counted, unused capacity is not',()=>{
 const x=structuredClone(flyer);newShuttleMovement(x,8);assert.equal(currentCraftTractorThrust(x,8),0);
 const a=moveShuttle(x,{type:'speed',change:2}),b=moveShuttle(a,{type:'advance'});
 assert.equal(currentCraftTractorThrust(b,8),2);
 const source={id:'ws',kind:'ship',class:'medium',q:b.q,r:b.r,speed:3,facing:1},diff=tractorVelocityDifference(source,b);
 assert.equal(diff,1);assert.equal(tractorPowerRequired({source,target:{...b,currentThrust:currentCraftTractorThrust(b,8)},velocityDifference:diff}).requiredPower,3);
 assert.equal(currentCraftTractorThrust(b,8,true),0);assert.equal(currentCraftTractorThrust({...b,disabled:true},8),0);
 assert.throws(()=>currentCraftTractorThrust(b,9),/current-turn/);
 assert.equal(currentCraftTractorThrust({...b,launchedTurn:9},9),0);
});
test('movement records refer to global battle turn after late launch and recovery',()=>{
 const x={...flyer,movement:{turn:1,spent:6}};newShuttleMovement(x,12);assert.equal(x.movement.turn,12);assert.equal(x.movement.spent,0);
 newFighterMovement(x,14);assert.equal(x.movement.turn,14);assert.equal(x.thrustUsed,0);
});
test('only light combat vessels survive normal reactor destruction and avoid overload',()=>{
 assert.equal(reactorDestroysHull(hull),true);assert.equal(reactorOverloadAllowed(hull),true);
 for(const cls of ['light_combat','lcv']){assert.equal(reactorDestroysHull({class:cls}),false);assert.equal(reactorOverloadAllowed({class:cls}),false);}
 assert.equal(reactorDestroysHull({class:'capital'}),true);
});
test('a destroyed reactor cannot provide power even with sufficient nominal surplus',()=>{
 const h={...hull,class:'light_combat',extraPower:20},trial={advancedSystems:initialiseAdvancedState(h)};
 const p=prepareShipPower({hull:h,trial,turn:1,destroyedSystems:['reactor']});
 assert.equal(p.allocation.reactorShutdown,true);assert.equal(p.budget.availablePower,0);assert.equal(p.advancedSystems.sustained.laser_1.online,false);
 assert.throws(()=>prepareShipPower({hull:h,trial,turn:1,destroyedSystems:['reactor'],purchasedThrust:1}));
});
test('a powerless surviving LCV is towable, a destroyed ordinary ship is not',()=>{
 const source={id:'ws',kind:'ship',class:'medium',q:4,r:4,speed:2,facing:1},target={...source,id:'l',class:'lcv',rammingFactor:17,reactorDestroyed:true};
 assert.equal(tractorPowerRequired({source,target}).requiredPower,5);
 assert.throws(()=>tractorPowerRequired({source,target:{...target,destroyed:true}}),/Destroyed/);
 assert.throws(()=>tractorPowerRequired({source,target:{...target,class:'capital',reactorDestroyed:true}}),/larger/);
});
