import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterFlightData,fighterOptionsForCarrier,SENTRI_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {fighterWeaponOptions,selectFighterWeapon,recordFighterWeaponFire,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {commitFighterOrders} from '../shared/fighter-orders.mjs';
import {prepareFighterExchange,advanceFighterExchange,fighterExchangePrompt,finishFighterExchange} from '../shared/fighter-combat.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {fighterAdaptiveOptionsForOwner,commitFighterAdaptiveEW,revealFighterAdaptiveEW} from '../shared/fighter-advanced-defences.mjs';
import {shieldForAttack} from '../shared/advanced-defences.mjs';
import {moveFighter,newFighterMovement} from '../shared/small-craft-movement.mjs';
import {resolveFighterCritical} from '../shared/fighter-support.mjs';
const id='vorlon-heavy-fighter-v2-2e-sf',d=fighterFlightData(id);
const unit=(type=id,owner='p1',name='v',count=6)=>({...newFighterFlight(type,count),id:name,owner_id:owner,kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0,motionFacing:0});
const geometry=()=>({allowed:true,range:1,direction:'forward'});
test('actual Heavy Fighter source: 48 unique 15-box tracks, printed statistics, no capacitor',()=>{
 const source=JSON.parse(readFileSync(new URL('../fighter-imports/'+id+'/fighter.json',import.meta.url)));
 assert.deepEqual(d,{...source,environmentalResistance:true,hyperspaceResistance:true});assert.equal(d.combatPoints,175);assert.equal(d.fullFlightCombatPoints,1050);assert.equal(d.structureBoxes,15);assert.equal(d.freeThrust,14);assert.equal(d.specialRules.emShield,1);assert.equal(d.specialRules.adaptiveArmour,2);assert.equal(d.specialRules.dropoutModifier,-4);
 const cells=d.flightTracks.flatMap(f=>f.fighters.flatMap(x=>[...x.damageBoxes,x.droppedOutRect,x.destroyedRect]));assert.equal(cells.length,816);assert.equal(new Set(cells.map(JSON.stringify)).size,816);assert.equal(d.flightTracks.length,8);assert.ok(d.flightTracks.every(f=>f.fighters.length===6&&f.fighters.every(x=>x.damageBoxes.length===15)));assert.equal(d.powerModel,undefined);assert.equal(d.advancedSensors,undefined);
 assert.equal(d.selectable,true);assert.deepEqual(fighterOptionsForCarrier({faction:d.faction,hangar:{fighters:6}}),[d]);
});
test('two independent shots or exactly one combined shot, shared critical recharge, fractional range',()=>{
 const f=unit();assert.deepEqual(fighterWeaponOptions(d).map(w=>w.id),['primary','secondary','combined']);
 const a=recordFighterWeaponFire(d,f,1,'primary');assert.throws(()=>selectFighterWeapon(d,a,1,'primary'));assert.throws(()=>selectFighterWeapon(d,a,1,'combined'));
 const b=recordFighterWeaponFire(d,a,1,'secondary');assert.throws(()=>selectFighterWeapon(d,b,1,'secondary'));assert.ok(selectFighterWeapon(d,b,2,'combined'));
 const c=recordFighterWeaponFire(d,f,1,'combined');for(const mode of ['primary','secondary','combined'])assert.throws(()=>selectFighterWeapon(d,c,1,mode));assert.throws(()=>selectFighterWeapon(d,{...c,flightCriticals:{rechargeLoss:1}},2,'primary'));
 const w=selectFighterWeapon(d,f,1,'combined');assert.equal(rollFighterWeaponDamage(w,()=>6),21);assert.equal(rollFighterWeaponDamage(d.weapon,()=>6),12);
 for(const [range,penalty] of [[1,-2],[2,-3],[3,-5],[4,-6]])assert.equal(fighterAttackModifiers({attacker:f,target:{kind:'ship'},weapon:w,range,defence:10,targetSizeIndex:0,targetJammer:false}).rangePenalty,penalty);
});
test('mixed attack/reservation rejects overlap and assigns unique defensive groups',()=>{
 const a=unit(),b=unit(SENTRI_FLIGHT_DATA.id,'p2','b');const primary={attackerId:a.id,targetId:b.id,weaponId:'primary'},secondary={...primary,weaponId:'secondary'},combined={...primary,weaponId:'combined'};
 assert.equal(commitFighterOrders([a,b],{},'p1',[primary,secondary],geometry).p1.length,2);assert.throws(()=>commitFighterOrders([a,b],{},'p1',[primary,combined],geometry));assert.throws(()=>commitFighterOrders([a,b],{},'p1',[combined,secondary],geometry));
 assert.equal(commitFighterOrders([a,b],{},'p1',[primary,{attackerId:a.id,role:'defensive',weaponId:'secondary'}],geometry).p1.length,2);
 assert.throws(()=>fighterDefensiveReserve(a,1,'combined'));
 assert.equal(new Set([...fighterDefensiveReserve(a,1,'primary').groups,...fighterDefensiveReserve(a,1,'secondary').groups].map(g=>g.id)).size,12);
});
test('actual combat exchange records both shots and survives JSON round-trip',()=>{
 const a=unit(),b=unit(SENTRI_FLIGHT_DATA.id,'p2','b');let exchange=prepareFighterExchange([a,b],[{attackerId:a.id,targetId:b.id,weaponId:'primary'},{attackerId:a.id,targetId:b.id,weaponId:'secondary'}],geometry,n=>n===20?1:4,1);
 assert.equal(exchange.attacks.length,2);assert.ok(exchange.attacks.every(x=>x.volleys.every(v=>v.length===1&&v[0]===10)));assert.equal(exchange.flights[0].weaponHistory.primary,1);assert.equal(exchange.flights[0].weaponHistory.secondary,1);
 exchange=JSON.parse(JSON.stringify(exchange));while(fighterExchangePrompt(exchange)){const p=fighterExchangePrompt(exchange);exchange=advanceFighterExchange(exchange,p.actorId,p.slots[0]);}assert.ok(exchange.damageLog.length>0);assert.ok(finishFighterExchange(exchange,()=>1).flights.length===2);
});
test('shield factor 1 in targeting and damage; shield lost on special critical',()=>{
 const a=unit(SENTRI_FLIGHT_DATA.id,'p2','a'),b=unit();assert.equal(shieldForAttack({attacker:a,target:b,turn:1,range:1}).strength,1);assert.equal(shieldForAttack({attacker:a,target:b,turn:1,range:0}),null);
 const args={attacker:a,target:b,weapon:SENTRI_FLIGHT_DATA.weapon,range:1,defence:7,targetSizeIndex:2,targetJammer:false};assert.equal(fighterAttackModifiers(args).shieldModifier,-1);
 const result=resolveFighterVolleys(b,{slot:1,direction:'forward',volleys:[8],shieldStrength:1,weaponCategory:'plasma',plasma:true,attackId:'hit',turn:1});assert.equal(result.results[0].shieldAbsorbed,1);assert.equal(result.results[0].armourApplied,4);assert.equal(result.flight.fighters[0].damage,3);
 b.fighters[0].lastDamagedTurn=1;const c=resolveFighterCritical(b,1,()=>12);assert.equal(c.result.effect,'special');assert.equal(shieldForAttack({attacker:a,target:c.flight,turn:1,range:1}),null);
});
test('adaptive armour is per fighter, shield-first, learns only once per weapon and publicly allocates next EW',()=>{
 let f=unit();const hit=(flight,slot,damage,attackId)=>resolveFighterVolleys(flight,{slot,direction:'forward',volleys:[damage],shieldStrength:1,weaponCategory:'particle',attackId,turn:1}).flight;
 f=hit(f,1,1,'zero');f=hit(f,1,3,'one');f=hit(f,1,3,'one');f=hit(f,2,3,'two');
 const s={turn:1,fighterFlights:[f]};assert.deepEqual(fighterAdaptiveOptionsForOwner(s,'p1'),[]);s.turn=2;
 const o=fighterAdaptiveOptionsForOwner(s,'p1');assert.equal(o.length,2);assert.equal(o[0].available.particle,1);assert.equal(o[1].available.particle,1);
 assert.throws(()=>commitFighterAdaptiveEW(s,'p2',{v:{1:{particle:1}}}));assert.throws(()=>commitFighterAdaptiveEW(s,'p1',{v:{1:{particle:2}}}));commitFighterAdaptiveEW(s,'p1',{v:{1:{particle:1}}});assert.deepEqual(f.fighters[0].adaptiveArmour.allocated,{});assert.deepEqual(fighterAdaptiveOptionsForOwner(s,'p1'),[]);assert.equal(revealFighterAdaptiveEW(s).length,1);
 const r=resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[7],weaponCategory:'particle',shieldStrength:1,attackId:'next',turn:2});assert.equal(r.results[0].adaptiveArmour,1);assert.equal(r.results[0].structureDamage,1);assert.deepEqual(f.fighters[1].adaptiveArmour.allocated,{});
});
test('gravitic movement and printed minus four dropout modifier use actual profile',()=>{
 const f={...unit(),speed:3,facing:1};newFighterMovement(f,1);const m=moveFighter(f,{type:'speed',change:2});assert.equal(m.speed,5);assert.equal(moveFighter(m,{type:'turn',steps:1,retainPivot:true}).facing,2);
 f.fighters[0].damage=7;f.fighters[0].lastDamagedTurn=1;f.fighters[1].damage=10;f.fighters[1].lastDamagedTurn=1;
 const r=finishFighterExchange({flights:[f],attacks:[],attackIndex:0,turn:1,damageLog:[]},()=>10);assert.equal(r.flights[0].fighters[0].droppedOut,false);assert.equal(r.flights[0].fighters[1].droppedOut,true);
});

test('activation preserves reviewed fighter bytes except availability and model linkage and enforces legal carrier purchase',()=>{
 const dir=new URL('../fighter-imports/'+id+'/',import.meta.url),review=JSON.parse(readFileSync(new URL('source-review.json',dir),'utf8'));
 const raw=readFileSync(new URL('fighter.json',dir),'utf8');
 const sha=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(sha(raw.replace('"selectable": true','"selectable": false').replace('"modelDeferred": false','"modelDeferred": true')),review.fighterSha256);
 assert.equal(sha(readFileSync(new URL('../public/images/vorlon-heavy-fighter-live.svg',import.meta.url))),review.liveSvgSha256);
 assert.equal(sha(readFileSync(new URL('../public/images/vorlon-heavy-fighter-v2-schematic.svg',import.meta.url))),review.schematicSvgSha256);
 const carrier={faction:d.faction,hangar:{fighters:12}};
 const bought=fighterPurchase(carrier,{[id]:2});assert.equal(bought.count,12);assert.equal(bought.points,2100);assert.equal(bought.flights.length,2);assert.ok(bought.flights.every(f=>f.flightType===id&&f.fighters.length===6));
 assert.throws(()=>fighterPurchase(carrier,{[id]:3}),RangeError);
 for(const h of [{...carrier,faction:'Centauri Republic'},{...carrier,hangar:{fighters:0}},{...carrier,hangar:{fighters:12,allowedFighterClass:'medium fighter'}}]){assert.ok(!fighterOptionsForCarrier(h).some(f=>f.id===id));assert.throws(()=>fighterPurchase(h,{[id]:1}),RangeError);}
});
