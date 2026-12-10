import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hasVorlonShipPetals,petalsOpen,petalArmour,petalRecharge,setShipPetals} from '../shared/vorlon-ship-petals.mjs';
import {crewDefence} from '../shared/crew-rules.mjs';
import {createVorlonPower,beginVorlonPower,beforeVorlonMovement} from '../shared/vorlon-power.mjs';
import {snapshotRepairTurn,repairOptionsForOwner,commitRepairOrders} from '../shared/battle-self-repair.mjs';
import {fighterWeaponOptions,selectFighterWeapon,recordFighterWeaponFire,fighterWeaponOrderSlots,rollFighterWeaponDamage} from '../shared/fighter-weapons.mjs';
import {individualAssaultAttack,assaultFighterTurnDelay,assaultFighterPurchasePlan} from '../shared/vorlon-assault-fighter.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const h=read('ship-imports-pending/vorlon-strike-cruiser-v1-2e-wa/ship.json');
const d=read('fighter-imports-pending/vorlon-assault-fighter-v2-2e-sf2/fighter.json');
test('published petals apply to explicitly reviewed Strike Cruiser source',()=>{
 assert.ok(hasVorlonShipPetals(h));assert.equal(hasVorlonShipPetals({...h,id:'vorlon-heavy-cruiser-v2-2e-sf'}),false);
 const state=setShipPetals(h,{},true);assert.equal(petalsOpen(h,state),true);assert.deepEqual(crewDefence(h,{public_state:{damage:state}}),Object.fromEntries(Object.entries(h.defence).map(([k,v])=>[k,v+1])));
 for(const s of h.scs.systems)assert.equal(petalArmour(h,state,s),s.section==='primary'?Math.max(0,s.armour-2):s.armour);
 assert.deepEqual(crewDefence(h,{public_state:{damage:setShipPetals(h,state,false)}}),h.defence);
 assert.throws(()=>setShipPetals({...h,id:'other'},state,true));
});
test('published petals and shutdown recharge bonuses are additive, rounded down and capped',()=>{
 assert.deepEqual([petalRecharge(10),petalRecharge(10,{open:true}),petalRecharge(10,{shutdown:true}),petalRecharge(10,{open:true,shutdown:true})],[10,15,20,25]);
 assert.equal(petalRecharge(9,{open:true}),13);
 const state={turn:0,capacitors:{cap:{charge:0,intact:40,rechargeRate:10,penalty:0}},payments:{},recharged:false,shutdown:false};
 const normal=beforeVorlonMovement(beginVorlonPower(state,1,false,false,true),1);
 assert.equal(normal.capacitors.cap.charge,15);assert.equal(beginVorlonPower(state,1,true,false,true).capacitors.cap.charge,25);
 const close=beforeVorlonMovement(beginVorlonPower(normal,2,false,false,false),2);assert.equal(close.capacitors.cap.charge,25);
});
test('petal adjustment is owner-only, once in Adjust Ship Systems, even without repair damage',()=>{
 const condition={damage:{libraryId:h.id,tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:0}])),destroyedSections:[],shipDestroyed:false},effects:{}};
 const ship={id:'s',owner_id:'p1',label:'Strike Cruiser',private_state:{trial:{libraryId:h.id,condition}}};
 const s={status:'active',phase:'power',turn:1,journal:[],ships:[ship]};
 const deps={profile:()=>h,live:()=>true,project:t=>structuredClone(t)};
 snapshotRepairTurn(s,deps);const command={shipId:'s',allocations:[],petalsOpen:true};
 assert.throws(()=>commitRepairOrders(s,'p1',command,deps));s.phase='adjust';
 assert.equal(repairOptionsForOwner(s,'p1',deps)[0].petalsOpen,false);
 assert.throws(()=>commitRepairOrders(s,'p2',command,deps));commitRepairOrders(s,'p1',command,deps);
 assert.equal(ship.private_state.trial.condition.damage.vorlonPetalsOpen,true);assert.equal(s.journal[0].petalsOpen,true);
 assert.deepEqual(repairOptionsForOwner(s,'p1',deps),[]);assert.throws(()=>commitRepairOrders(s,'p1',command,deps));
});
test('Assault Fighter has four exclusive shot slots, two combined gun shots or one all-gun blast',()=>{
 const opts=fighterWeaponOptions(d);assert.equal(opts.length,7);
 let f={flightType:d.id,fighters:[{slot:1,damage:0}]};
 assert.deepEqual(fighterWeaponOrderSlots(d,'all-guns'),['shot-1','shot-2','shot-3','shot-4']);
 for(const id of ['primary','gun-1-shot-2','gun-2-shot-1','gun-2-shot-2'])f=recordFighterWeaponFire(d,f,1,id);
 assert.throws(()=>selectFighterWeapon(d,f,1,'all-guns'));assert.equal(selectFighterWeapon(d,f,2,'all-guns').damage,'4d6+9');
 f={flightType:d.id,fighters:[{slot:1,damage:0}]};f=recordFighterWeaponFire(d,f,1,'gun-1-combined');
 assert.throws(()=>selectFighterWeapon(d,f,1,'primary'));assert.throws(()=>selectFighterWeapon(d,f,1,'all-guns'));assert.equal(selectFighterWeapon(d,f,1,'gun-2-combined').damage,'2d6+9');
 f=recordFighterWeaponFire(d,f,1,'gun-2-combined');assert.throws(()=>selectFighterWeapon(d,f,1,'gun-2-shot-2'));
 assert.equal(rollFighterWeaponDamage(opts.find(w=>w.id==='all-guns'),()=>6),33);
});
test('Assault Fighter uses direct d20 individual hit, not flight-level margin',()=>{
 const f={flightType:d.id,fighters:[{slot:1,damage:0}]},w=fighterWeaponOptions(d)[0];
 assert.equal(individualAssaultAttack(d,f,10,10,w).hits,1);assert.equal(individualAssaultAttack(d,f,10,11,w).hits,0);assert.equal(individualAssaultAttack(d,{...f,fighters:[{slot:1,damage:30}]},20,1,w).hits,0);
 assert.deepEqual([0,1,4,5,8,9].map(speed=>assaultFighterTurnDelay(d,speed)),[0,1,1,2,2,3]);
});
test('publisher FAQ occupancy and points validated for individual Assault Fighters',()=>{
 const carrier={faction:'Vorlon Empire',hangar:{fighters:12}};const plan=assaultFighterPurchasePlan(d,carrier,6);
 assert.equal(plan.points,1770);assert.equal(plan.hangarBoxes,12);assert.equal(plan.units.length,6);assert.ok(plan.units.every(x=>x.fighterCount===1&&!x.usesCatapult));
 assert.throws(()=>assaultFighterPurchasePlan(d,carrier,7));assert.throws(()=>assaultFighterPurchasePlan(d,carrier,6,1));assert.throws(()=>assaultFighterPurchasePlan(d,{...carrier,faction:'Centauri Republic'},1));
});

import {fighterFlightData,fighterOptionsForCarrier,FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {newFighterFlight,resolveFlightAttack,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {newFighterMovement,moveFighter,fighterMovementOptions} from '../shared/small-craft-movement.mjs';
import {resolveFighterCritical} from '../shared/fighter-support.mjs';
import {fighterShieldStrength,fighterAdaptiveState} from '../shared/fighter-advanced-defences.mjs';
test('registered individual craft uses shared fighter resolution and rejects unreviewed carriers',()=>{
 const carrier={faction:'Vorlon Empire',hangar:{fighters:12}},profile=fighterFlightData(d.id);
 assert.equal(profile.selectable,true);assert.equal(FIGHTER_CATALOG.filter(x=>x.id===d.id).length,1);assert.ok(!fighterOptionsForCarrier(carrier).some(x=>x.id===d.id));
 assert.throws(()=>newFighterFlight(d.id,2));const unit={...newFighterFlight(d.id,1),kind:'fighter-flight',id:'assault'};
 assert.equal(resolveFlightAttack(unit,10,11,fighterWeaponOptions(profile)[0]).hits,0);
 assert.equal(resolveFlightAttack(unit,10,10,fighterWeaponOptions(profile)[0]).hits,1);
 assert.equal(fighterShieldStrength(unit),2);assert.equal(fighterAdaptiveState(profile,unit.fighters[0]).pool,3);
 const hit=resolveFighterVolleys(unit,{slot:1,direction:'forward',volleys:[8],shieldStrength:2,weaponCategory:'electromagnetic',weaponOrigin:'first-one',turn:1,attackId:'test'});
 assert.equal(hit.flight.fighters[0].damage,2);
 const shock=resolveFighterVolleys(unit,{slot:1,direction:'forward',volleys:[8],shock:true,firstOneWeapon:true,turn:1,attackId:'shock'});
 assert.equal(shock.flight.fighters[0].damage,8);assert.equal(shock.flight.fighters[0].shockDropoutTurn,undefined);assert.equal(shock.results[0].forcedDropout,false);
 const critical=resolveFighterCritical({...unit,fighters:[{...unit.fighters[0],damage:1,lastDamagedTurn:1}]},1,()=>20);
 assert.equal(critical.result.total,19);assert.equal(critical.result.effect,'recharge');
});
test('individual Assault Fighter carries printed quarter-speed turn delay, retains snap turn and gravitic pivot',()=>{
 let f={...newFighterFlight(d.id,1),kind:'fighter-flight',q:0,r:0,facing:1,motionFacing:1,speed:8};
 newFighterMovement(f,1);
 f=moveFighter(f,{type:'turn',steps:2});assert.equal(f.movement.spent,6);assert.equal(f.movement.turnDelay,2);
 assert.throws(()=>moveFighter(f,{type:'turn',steps:1}));
 f=moveFighter(f,{type:'advance'});assert.equal(f.movement.turnDelay,1);
 newFighterMovement(f,2);assert.equal(f.movement.turnDelay,1);f=moveFighter(f,{type:'advance'});assert.equal(f.movement.turnDelay,0);
 assert.ok(fighterMovementOptions(f).some(o=>o.action.type==='turn'&&o.action.shortenBy===1));
 f=moveFighter(f,{type:'turn',steps:1,shortenBy:1});assert.equal(f.movement.turnDelay,1);
 assert.throws(()=>moveFighter(f,{type:'jink',levels:5}));
});

import ship0 from '../shared/ships/vorlon/vorlon-battle-destroyer-v2-2e-sf.mjs';
import ship1 from '../shared/ships/vorlon/vorlon-destroyer-escort-v2-2e-sf.mjs';
import ship2 from '../shared/ships/vorlon/vorlon-transport-v2-2e-sf.mjs';
import ship3 from '../shared/ships/vorlon/vorlon-scout-v2-2e-sf.mjs';
import ship4 from '../shared/ships/vorlon/vorlon-light-carrier-v2-2e-sf.mjs';
import ship5 from '../shared/ships/vorlon/vorlon-heavy-cruiser-v2-2e-sf.mjs';
import ship6 from '../shared/ships/vorlon/vorlon-light-cruiser-v2-2e-sf.mjs';
import ship7 from '../shared/ships/vorlon/vorlon-heavy-carrier-v2-2e-sf.mjs';
import ship8 from '../shared/ships/vorlon/vorlon-dreadnought-v2-2e-sf.mjs';
import heavyDestroyer from '../shared/ships/vorlon/vorlon-heavy-destroyer-v1-2e-wa.mjs';
test('Wars of the Ancients p56 operational petals follow actual Vorlon ship classes',()=>{
 for(const ship of [ship0,ship1,ship2,ship3,ship4,heavyDestroyer,h]){
  assert.equal(hasVorlonShipPetals(ship),true,ship.id);
  const opened=setShipPetals(ship,{},true);
  assert.equal(petalsOpen(ship,opened),true);
  assert.equal(petalsOpen(ship,{}),false);
  assert.deepEqual(crewDefence(ship,{public_state:{damage:opened}}),Object.fromEntries(Object.entries(ship.defence).map(([k,v])=>[k,v+1])));
 }
 for(const ship of [ship5,ship6,ship7,ship8,{...ship2,faction:'Minbari Federation'},{...ship2,source:undefined}])assert.equal(hasVorlonShipPetals(ship),false,ship.id);
 assert.equal(hasVorlonShipPetals({...ship2,class:'light_combat'}),true);
 assert.throws(()=>setShipPetals(ship2,{shipDestroyed:true},true));
});

test('isolated runtime staged Assault Fighter record matches pending reviewed source exactly',()=>assert.deepEqual(read('shared/vorlon-assault-fighter-staged.json'),d));
