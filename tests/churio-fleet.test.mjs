import test from 'node:test';
import assert from 'node:assert/strict';
import {VARLA_PRIDO,CHURIO_MOGRATH,CHURIO_SHIPS} from '../shared/churio-ships.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {MOGRATH} from '../shared/mograth.mjs';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {crewFor} from '../shared/crew-rules.mjs';
import {enhancementInitiative} from '../shared/ship-enhancement-rules.mjs';
import {defensiveInterceptRating} from '../shared/defensive-targeting-rules.mjs';
import {fighterPurchase,validateFleet,fleetTotals} from '../shared/fleet-setup.mjs';
import {applyFleetPreset,fleetPresetAvailable} from '../shared/fleet-presets.mjs';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {readFile} from 'node:fs/promises';
const members=[{user_id:'a',role:'host'},{user_id:'b',role:'passive'}],opponent={ownerId:'b',catalogId:PRIMUS.id,q:15,r:10,facing:3,speed:0,fighterFlights:{}};
test('unique variants have complete, non-overlapping SCS tracks and independent baselines',async()=>{
 for(const h of CHURIO_SHIPS){const a=validateShipRecord(h);assert.ok(a.valid,JSON.stringify(a.issues));assert.deepEqual(a.warnings,[]);assert.equal(getBuiltinShip(h.id),h);assert.equal(hullProfile(h.id),h);const rects=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));for(let i=0;i<rects.length;i++){const a=rects[i];assert.ok(a[0]>=0&&a[1]>=0&&a[2]<=612&&a[3]<=792);for(const b of rects.slice(i+1))assert.ok(!(a[0]<b[2]-.02&&a[2]>b[0]+.02&&a[1]<b[3]-.02&&a[3]>b[1]+.02),'Overlapping boxes '+a+' / '+b);}
 const svg=await readFile(new URL('../public'+h.scsImage,import.meta.url),'utf8'),live=await readFile(new URL('../public'+h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg'),import.meta.url),'utf8');assert.equal(svg,live);assert.match(live,/viewBox="0 0 612 792"/);assert.match(live,/id="churio-refit"/);assert.match(live,/<text /);}
 assert.equal(PRIMUS.weaponMounts.length,12);assert.equal(MOGRATH.weaponMounts.length,6);assert.equal(PRIMUS.hangar.fighters,12);
 assert.equal(VARLA_PRIDO.weaponMounts.length,15);assert.equal(CHURIO_MOGRATH.weaponMounts.length,8);assert.equal(VARLA_PRIDO.damageDiagram.totalBoxes,528);assert.equal(CHURIO_MOGRATH.damageDiagram.totalBoxes,215);
});
test('only Churio hulls have elite crew; guardian upgrade and officer bonuses remain per hull',()=>{assert.equal(crewFor(PRIMUS).level,0);assert.equal(crewFor(MOGRATH).level,0);for(const h of CHURIO_SHIPS)assert.equal(crewFor(h).level,1);assert.equal(enhancementInitiative(VARLA_PRIDO,{}),4);assert.equal(enhancementInitiative(CHURIO_MOGRATH,{}),13);assert.equal(hullThrusters(CHURIO_MOGRATH.id).aft_port_thrust,7);for(const id of ['guardian','guardian_7','guardian_8'])assert.equal(defensiveInterceptRating(CHURIO_MOGRATH,id,-3),-4);assert.equal(defensiveInterceptRating(MOGRATH,'guardian',-3),-3);});
test('13 fixed Sentri are billed individually and instantiated as 6+6+1',()=>{const p=fighterPurchase(VARLA_PRIDO);assert.equal(p.count,13);assert.equal(p.points,546);assert.deepEqual(p.flights.map(f=>f.fighters.length),[6,6,1]);assert.throws(()=>fighterPurchase(VARLA_PRIDO,{'centauri-razik-v2-2e-sf':1}),/fixed/i);assert.equal(listBuiltinShips().find(x=>x.id===VARLA_PRIDO.id).fixedFighterComplement.count,13);});
test('preset replaces just chosen side, deploys seven ships, retains opponent, rejects duplicate unique hull',()=>{assert.ok(fleetPresetAvailable('house-churio'));const entries=applyFleetPreset([opponent,{...opponent,ownerId:'a'}],members,'a','standard','free','house-churio');assert.equal(entries.length,8);assert.deepEqual(entries[0],opponent);assert.equal(entries.filter(x=>x.catalogId==='centauri-demos-v3-2e-sf').length,2);assert.equal(entries.filter(x=>x.catalogId==='centauri-maximus-v2-2e-sf').length,1);assert.equal(validateFleet(entries,members,'standard').length,8);assert.equal(fleetTotals(entries,members)[0].points,5442);assert.throws(()=>applyFleetPreset(entries,members,'b','standard','free','house-churio'),/unique/);assert.throws(()=>validateFleet([...entries,{...entries[1],ownerId:'b'}],members,'standard'),/unique/i);});
test('preset starts actual battle with three Sentri flights and seven ships on selected side',()=>{const entries=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio'),members,'standard');const rows=entries.map((e,i)=>({id:'s'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{...newVorchanTrialState('s'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));const b=initialiseBattle(rows,members,'standard',{operations:true});assert.equal(b.ships.filter(x=>x.owner_id==='a').length,7);assert.deepEqual(b.fighterFlights.map(f=>f.fighters.length),[6,6,1]);const flagship=b.ships.find(x=>x.public_state.libraryId===VARLA_PRIDO.id);assert.equal(flagship.public_state.combatPoints,2021);});
test('Vorchar display label contains no Shared Hull',()=>{assert.equal(SHOWCASE_MODELS.find(x=>x.id==='vorchar').label,'Vorchar Warscout');});

import {effectiveCondition,newCondition} from '../shared/ship-condition.mjs';
import {executeBattle} from '../shared/automated-battle.mjs';
import {rollVorchanDamage,initialVorchanDamage,applyVorchanStandardVolley,damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
import {hangarOptions,applyHangar,jumpAvailability,openJumpPoint,closePoint} from '../shared/vorchan-operations.mjs';
import {jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
function churioBattle(){
 const entries=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio'),members,'standard');
 const rows=entries.map((e,i)=>({id:'s'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:5,private_state:{trial:{...newVorchanTrialState('s'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));
 return initialiseBattle(rows,members,'standard',{operations:true});
}
const find=(b,h)=>b.ships.find(s=>s.public_state.libraryId===h.id);
test('Churio ships buy enhanced thrust in authoritative power phase and roll enhanced initiative',()=>{
 let b=churioBattle();
 for(const s of b.ships){const elite=[VARLA_PRIDO.id,CHURIO_MOGRATH.id].includes(s.public_state.libraryId);b=executeBattle(b,s.owner_id,{type:'power',shipId:s.id,purchasedThrust:elite?1:0},()=>10);}
 assert.equal(b.phase,'initiative');
 for(const [h,bonus] of [[VARLA_PRIDO,4],[CHURIO_MOGRATH,13]]){let s=find(b,h),t=s.private_state.trial,e=effectiveCondition(t,1);assert.equal(e.freeThrust,11);assert.equal(e.sensorStrength,h.sensorStrength+1);assert.equal(t.powerAllocation.purchasedThrust,1);assert.equal(t.powerAllocation.unusedPower,0);b=executeBattle(b,s.owner_id,{type:'initiative',unitId:s.id},()=>10);assert.equal(find(b,h).private_state.trial.initiative.printedBonus,bonus);}
});
test('new mounts resolve damage and receive damage through revised hit tables',()=>{
 assert.equal(rollVorchanDamage({libraryId:VARLA_PRIDO.id,mountId:'twin_13',dice:[5],range:1}).damage,10);
 assert.equal(rollVorchanDamage({libraryId:VARLA_PRIDO.id,mountId:'heavy_15',dice:[9,10],range:1}).damage,26);
 assert.deepEqual(damageSystemCandidates('heavy_array','aft',VARLA_PRIDO.id),['heavy_15']);
 assert.deepEqual(damageSystemCandidates('guardian_array','primary',CHURIO_MOGRATH.id).sort(),['guardian','guardian_7','guardian_8'].sort());
 const hit=applyVorchanStandardVolley({state:initialVorchanDamage(VARLA_PRIDO.id),damage:5,incoming:'aft',locationRoll:13});
 assert.equal(hit.state.tracks.heavy_15.marked,2);
});
test('all three Guardian upgrades apply through actual defensive fire resolver',()=>{
 const b=churioBattle(),source=find(b,PRIMUS),defender=find(b,CHURIO_MOGRATH);
 const mount=hullProfile(source.public_state.libraryId).weaponMounts.find(m=>m.weaponId==='twin-array').id;
 const attack={shipId:source.id,mountId:mount,gun:1,targetId:defender.id,role:'offensive'};
 const reserves=['guardian','guardian_7','guardian_8'].map(mountId=>({shipId:defender.id,mountId,gun:1,role:'defensive'})),attackId=[source.id,mount,1].join(':');
 const result=interceptModifiers({ships:b.ships,declarations:[{playerId:source.owner_id,fire:{shots:[attack]}},{playerId:defender.owner_id,fire:{shots:reserves}}],defences:[{playerId:defender.owner_id,defence:{assignments:reserves.map(r=>({...r,attackId}))}}]});
 assert.equal(result[attackId].total,-9);assert.deepEqual(result[attackId].contributions.map(c=>c.base),[-4,-4,-4]);
});
test('Elite hangar launches twelve Sentri then the single fighter and Mograth jump recharges',()=>{
 const b=churioBattle(),flag=find(b,VARLA_PRIDO),escort=find(b,CHURIO_MOGRATH),flights=b.fighterFlights;
 assert.equal(hangarOptions(b,flag).rate,12);assert.throws(()=>applyHangar(b,flag,{launchFighters:flights.map(f=>f.id)}),/rate exceeded/);
 applyHangar(b,flag,{launchFighters:flights.slice(0,2).map(f=>f.id)});b.turn++;
 applyHangar(b,flag,{launchFighters:[flights[2].id]});assert.ok(flights.every(f=>f.status==='deployed'));
 assert.ok(jumpAvailability(b,escort).ready);openJumpPoint(b,escort,{q:escort.q,r:escort.r,facing:escort.facing},()=>100);closePoint(b,b.jumpPoints[0]);assert.equal(escort.private_state.trial.jump.readyTurn,b.turn+16);assert.equal(jumpRechargeAfterShutdown(CHURIO_MOGRATH,b.turn),b.turn+160);
});


import {CHURIO_BATTLE_DAMAGE,applyChurioBattleDamage} from '../shared/churio-battle-damage.mjs';
test('Churio preset carries the five recorded damage states into battle',()=>{
 const entries=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio'),members,'standard');
 const rows=entries.map((e,i)=>({id:'s'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{...newVorchanTrialState('s'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,...(e.churioDamageSlot!==undefined?{churioDamageSlot:e.churioDamageSlot}:{}),fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));
 const battle=initialiseBattle(rows,members,'standard',{operations:true});
 for(const [i,expected] of CHURIO_BATTLE_DAMAGE.entries()){
  const ship=battle.ships.find(s=>s.id==='s'+(i+1)),condition=ship.private_state.trial.condition;
  for(const [id,n] of Object.entries(expected.marked))assert.equal(condition.damage.tracks[id].marked,n);
  assert.deepEqual(condition.effects,expected.effects);
 }
 assert.throws(()=>validateFleet([...entries,{...entries[2]}],members,'standard'),/duplicate Churio/);
 assert.throws(()=>applyChurioBattleDamage({},hullProfile(PRIMUS.id),0),/Invalid/);
});


test('dated Churio presets share roster but only May carries battle damage',()=>{
 const january=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio-undamaged'),members,'standard');
 const may=validateFleet(applyFleetPreset([opponent],members,'a','standard','free','house-churio'),members,'standard');
 assert.ok(fleetPresetAvailable('house-churio-undamaged'));
 assert.deepEqual(january.slice(1).map(e=>e.vesselName),['Varla Prido','Harlock','Havelock','Coalarlis','Vacelini','Garaele',"Eperre'lea"]);
 assert.deepEqual(january,may.map(({churioDamageSlot,...entry})=>entry));
 assert.deepEqual(may.slice(1).map(e=>e.churioDamageSlot),[0,1,2,3,4,undefined,undefined]);
 const rows=january.map((e,i)=>({id:'j'+i,owner_id:e.ownerId,label:e.catalogId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{...newVorchanTrialState('j'+i,e.ownerId,e.q,e.r,e.facing),libraryId:e.catalogId,shipDataRevision:hullProfile(e.catalogId).dataRevision,fighterFlights:e.fighterFlights,fighterComplement:fighterPurchase(getBuiltinShip(e.catalogId),e.fighterFlights).flights}}}));
 const battle=initialiseBattle(rows,members,'standard',{operations:true});
 for(const ship of battle.ships.filter(s=>s.owner_id==='a')){
  const condition=ship.private_state.trial.condition;
  assert.ok(Object.values(condition.damage.tracks).every(t=>t.marked===0));
  assert.deepEqual(condition.effects,newCondition(ship.public_state.libraryId).effects);
 }
});
