import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TARZA_FLIGHT_DATA as t,GORITH_FLIGHT_DATA,fighterFlightData,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {LIGHT_ION_TORPEDO as p,purchaseFighterAmmunition,spendFighterAmmunition,reloadFighterAmmunition} from '../shared/fighter-ammunition.mjs';
test('Tarza exact source statistics and Rare parent; enabled in purchase list',()=>{
 assert.equal(fighterFlightData(t.id),t);assert.equal(t.variantOf,GORITH_FLIGHT_DATA.id);assert.equal(t.deployment,'Rare');assert.equal(t.selectable,true);
 assert.deepEqual([t.serviceYear,t.combatPoints,t.fullFlightCombatPoints,t.structureBoxes,t.freeThrust,t.initiativeBonus,t.offensiveBonus,t.rammingFactor,t.jinkingLimit],[2255,45,270,10,9,18,5,18,8]);
 assert.deepEqual(t.defence,{forward:7,aft:7,port:9,starboard:9});assert.deepEqual(t.armour,{forward:2,aft:2,port:2,starboard:2});
 assert.equal(t.weapon.guns,2);assert.equal(t.weapon.linked,true);assert.equal(t.ammunitionWeapon,p);
 assert.equal(t.optionalNavigator.combatPointsEach,10);assert.equal(t.optionalNavigator.allFightersRequired,true);assert.equal(t.optionalNavigator.requiresLineOfSight,true);
 const h={faction:'Narn Regime',hangar:{fighters:6}};
 assert.ok(fighterOptionsForCarrier(h).some(f=>f.id===t.id));assert.equal(fighterPurchase(h,{[t.id]:1}).points,462);
});
test('Source flight geometry and original SVGs retained',()=>{
 const g=JSON.parse(readFileSync('fighter-imports/tarza/source-geometry.json','utf8'));assert.equal(g.sourceSha256,t.source.sha256);
 const r=g.flights.flatMap(f=>[...f.printedNoteBoxes,...f.fighters.flatMap(x=>[...x.damageBoxes,x.droppedOut,x.destroyed])]);assert.equal(r.length,608);assert.equal(new Set(r.map(JSON.stringify)).size,608);
 for(const name of ['narn-tarza-v2-schematic.svg','narn-tarza-live.svg'])assert.match(readFileSync('public/images/'+name,'utf8'),/viewBox="0 0 612 792"/);
});
test('Existing generic light ion torpedo primitives support physical individual ammunition, retained alongside fleet integration',()=>{
 assert.deepEqual([p.capacity,p.launchRate,p.reloadRate,p.points,p.range,p.fixedDamage,p.missileAttackBonus],[4,1,1,8,20,10,0]);
 assert.equal(purchaseFighterAmmunition(p,[4,4,4,4,4,4]).points,192);
 assert.throws(()=>purchaseFighterAmmunition(p,[5]));
 let x={slot:1,ammunition:{[p.id]:4}};x=spendFighterAmmunition(x,p,1,1);assert.equal(x.ammunition[p.id],3);assert.throws(()=>spendFighterAmmunition(x,p,1,1));
 const f={status:'aboard',recoveredTurn:1,fighters:[x]};const next=reloadFighterAmmunition(f,p,1,[{slot:1,count:1}],2);assert.equal(next.stock,0);assert.equal(next.flight.fighters[0].ammunition[p.id],4);
});
