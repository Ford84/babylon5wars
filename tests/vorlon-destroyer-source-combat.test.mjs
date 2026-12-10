import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {newCondition,projectTrial,effectiveCondition} from '../shared/ship-condition.mjs';
import {initialiseAdvancedState,advancedDefenceCondition} from '../shared/advanced-ship-state.mjs';
import {initialiseVorlonTrial,vorlonScenarioCharge,prepareVorlonAllocation,settleVorlonMovement,capacitorCharge,vorlonRepairCondition} from '../shared/vorlon-power.mjs';
import {prepareModernFire,settleModernDefence} from '../shared/vorlon-combat-bridge.mjs';
import {resolveVorchanShipFire,attackId,initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {rollVorchanDamage,damageSystemCandidates,vorchanPostTurnStructureLoss,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {beginSelfRepairTurn,selfRepairBudget} from '../shared/self-repair.mjs';
const source=JSON.parse(readFileSync(new URL('../ship-imports/vorlon-stage2/battle-destroyer.draft.json',import.meta.url),'utf8'));
// Exercise the actual transcribed SCS and catalogue cards under the scoped test
// registry. Only the ID changes. No synthetic geometry, no activation flags.
const h={...source,id:'custom-test:vorlon-destroyer-source',weapons:source.weapons.map(w=>shipWeapon(w.id,w.mounts))};
const enemy=hullProfile(LIB.id);
function setup({charge=12,shutdown=false,commandLost=false,extraThrust=0}={}){
 setClientBattleHulls([h]);
 let t={libraryId:h.id,condition:beginSelfRepairTurn(h,newCondition(h.id),1),weaponReadiness:initialWeaponHistory(1,h.id),advancedSystems:initialiseAdvancedState(h),ewAllocation:{turn:1,offensive:{b:4},defensive:0}};
 if(commandLost)t.condition.damage.tracks.command.marked=16;
 t=initialiseVorlonTrial(h,t,vorlonScenarioCharge(h,{vorlonStartingCharge:{v:{power_capacitor:charge}}},'v'));
 const p=prepareVorlonAllocation({hull:h,trial:t,turn:1,condition:effectiveCondition(t,1),shutdown,purchasedThrust:extraThrust});
 t=projectTrial(settleVorlonMovement(h,{...t,vorlonPower:p.state,powerAllocation:p.allocation},1),1);
 const v={id:'v',owner_id:'p1',q:0,r:0,facing:1,speed:0,public_state:{libraryId:h.id},private_state:{trial:t}};
 const b={id:'b',owner_id:'p2',q:4,r:0,facing:4,speed:0,public_state:{libraryId:enemy.id},private_state:{trial:projectTrial({libraryId:enemy.id,condition:newCondition(enemy.id),weaponReadiness:initialWeaponHistory(1,enemy.id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false},ewAllocation:{turn:1,offensive:{v:2},defensive:0}},1)}};
 return {v,b,t,ships:[v,b]};
}
test.after(()=>setClientBattleHulls([]));
test('original source hull powers up with real 24 capacity, 12 free thrust and 12 sensors',()=>{
 const {t}=setup({extraThrust:1});const c=effectiveCondition(t,1);assert.equal(capacitorCharge(t.vorlonPower),21);assert.equal(c.freeThrust,12);assert.equal(c.sensorStrength,12);assert.equal(c.powerOff,false);
 const g=thrusterGroups(h.id);assert.equal(g.aft.length,4);assert.equal(g.forward.length,2);assert.equal(g.port.length,1);assert.equal(g.starboard.length,1);
 assert.deepEqual(damageSystemCandidates('lightning_cannon','forward',h.id),['lightning_port','lightning_starboard']);
});
test('real SCS shutdown leaves free thrust and EW available, switches off all four shields and doubles repair',()=>{
 const {t}=setup({charge:0,shutdown:true});const c=effectiveCondition(t,1),d=advancedDefenceCondition(h,t,1,c.destroyedSystems);
 assert.equal(capacitorCharge(t.vorlonPower),24);assert.equal(c.freeThrust,12);assert.equal(c.sensorStrength,12);assert.equal(d.shields.length,4);assert.ok(d.shields.every(x=>x.strength===0));
 assert.equal(selfRepairBudget(h,vorlonRepairCondition(h,t,1),'self_repair').perTurn,8);
});
test('real SCS command loss applies autonomy without disabling engine or sensors',()=>{
 const {t}=setup({charge:0,commandLost:true});const c=effectiveCondition(t,1),d=advancedDefenceCondition(h,t,1,c.destroyedSystems);
 assert.equal(c.commandDisabled,false);assert.equal(c.freeThrust,9);assert.equal(c.sensorStrength,10);assert.equal(c.initiativeModifier,-2);assert.equal(capacitorCharge(t.vorlonPower),9);
 assert.ok(d.shields.every(x=>x.strength===3));assert.equal(selfRepairBudget(h,vorlonRepairCondition(h,t,1),'self_repair').perTurn,2);
});
test('real forward arcs support medium Lightning Cannon and boosted Discharge Gun in same turn',()=>{
 const x=setup();for(const m of h.weaponMounts)assert.equal(checkMountArc({shooter:x.v,target:x.b,arc:m.arc}).allowed,true,m.id);
 const orders=[{id:'m',kind:'lightning',mountIds:['lightning_port','lightning_starboard'],role:'offensive',targetId:'b',order:1,mode:'Raking'},{id:'d',kind:'discharge',mountId:'discharge_forward',powerLevel:3,role:'offensive',targetId:'b',order:2,mode:'Raking'}];
 const p=prepareModernFire({ship:x.v,ships:x.ships,trial:x.t,turn:1,orders,ewSnapshot:x.ships});x.v.private_state.trial=p.trial;
 assert.equal(capacitorCharge(p.trial.vorlonPower),14);
 const out=resolveVorchanShipFire({turn:1,ships:x.ships,declarations:[{playerId:'p1',fire:p.fire}],defences:[],rolls:p.fire.shots.map(s=>({attackId:attackId(s),roll:1})),terrainVerified:true});
 assert.equal(out.complete,true,JSON.stringify(out.results.flatMap(a=>a.blockers)));assert.equal(out.results.length,2);
 assert.ok(out.results.every(a=>a.hit));
 const dice=out.results.map(a=>({attackId:a.id,...shipDamageDice(null,a,()=>5),subVolleys:[]}));
 assert.deepEqual(dice.map(a=>a.damageDice.length),[2,4]);
 assert.equal(rollVorchanDamage({committedShot:out.results[0],dice:dice[0].damageDice,range:4}).damage,26);
 assert.equal(rollVorchanDamage({committedShot:out.results[1],dice:dice[1].damageDice,range:4}).damage,24);
 dice[0].subVolleys=[{locationRoll:16},{locationRoll:16},{locationRoll:16}];
 dice[1].subVolleys=[{locationRoll:16},{locationRoll:16},{locationRoll:16}];
 const r=adjudicateVorchanShipTier({turn:1,ships:x.ships,attacks:out.results,rollJournal:dice,defenderChoices:Object.fromEntries(out.results.map(a=>[a.id,{incoming:'forward'}]))});
 assert.equal(r.complete,true,JSON.stringify(r.pending));assert.ok(r.states.b.tracks.forward_structure.marked>0);
});

test('HCV prongs survive loss of the forward block but ordinary forward systems do not',()=>{
 const {t}=setup(),d=structuredClone(t.condition.damage);d.tracks.forward_structure.marked=80;d.destroyedSections=['forward'];
 const after=vorchanPostTurnStructureLoss(d);
 assert.equal(after.tracks.lightning_port.marked,0);assert.equal(after.tracks.lightning_starboard.marked,0);assert.equal(after.tracks.discharge_forward.marked,10);
 d.tracks.lightning_port.marked=15;assert.equal(vorchanPostTurnStructureLoss(d).tracks.lightning_port.marked,15);
});
test('earlier-tier loss cancels combined shot and refunds only unfired reserved energy',async()=>{
 const {filterAfterBallistics}=await import('../shared/ballistic-ship-tier.mjs');
 const x=setup(),orders=[{id:'m',kind:'lightning',mountIds:['lightning_port','lightning_starboard'],role:'offensive',targetId:'b',order:1,mode:'Raking'},{id:'d',kind:'discharge',mountId:'discharge_forward',powerLevel:3,role:'offensive',targetId:'b',order:2,mode:'Raking'}];
 const p=prepareModernFire({ship:x.v,ships:x.ships,trial:x.t,turn:1,orders,ewSnapshot:x.ships});x.v.private_state.trial=p.trial;
 const state={ships:x.ships,turn:1,declarations:[{playerId:'p1',fire:p.fire}],defences:[{playerId:'p1',defence:{assignments:[]}}]};
 settleModernDefence({state,playerId:'p1',assignments:[]});
 x.v.private_state.trial.condition.damage.tracks.lightning_port.marked=15;
 filterAfterBallistics(state);
 assert.equal(state.declarations[0].fire.shots.length,1);assert.equal(state.declarations[0].fire.shots[0].mountId,'discharge_forward');
 assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),18);
 filterAfterBallistics(state);assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),18);
});

test('ordinary shuttle launch and recovery take two autonomous hangar steps without reducing rate',async()=>{
 const {autonomousShuttlePlan}=await import('../shared/vorlon-autonomous-shuttles.mjs');
 const {t}=setup({commandLost:true}),o={available:true,rate:2,capacity:2,aboard:['s1','s2'],recover:[],lossOptions:[{id:'s1'},{id:'s2'}]};
 const start=autonomousShuttlePlan(h,t,1,o,{launch:['s1','s2'],recover:[],loss:[]});
 assert.equal(start.defer,true);assert.equal(start.pending.completeTurn,2);
 const next={...t,autonomousShuttleOperation:start.pending};
 assert.throws(()=>autonomousShuttlePlan(h,next,1,o,{launch:[],recover:[],loss:[]}),/not ready/);
 const finish=autonomousShuttlePlan(h,next,2,o,{launch:[],recover:[],loss:[]});
 assert.equal(finish.completed,true);assert.deepEqual(finish.launch,['s1','s2']);
 const recover=autonomousShuttlePlan(h,t,1,{...o,aboard:[],recover:['s1'],lossOptions:[]},{launch:[],recover:['s1'],loss:[]});
 const interrupted=autonomousShuttlePlan(h,{...t,autonomousShuttleOperation:recover.pending},2,{...o,aboard:[],recover:[],lossOptions:[]},{launch:[],recover:[],loss:[]});
 assert.equal(interrupted.cancelled,true);assert.deepEqual(interrupted.recover,[]);
});

test('actual Destroyer hangar delays launch, completes next turn, and delays recovery',async()=>{
 const {enableOperations,applyHangar,hangarOptions}=await import('../shared/vorchan-operations.mjs');
 const x=setup({commandLost:true}),state={ships:x.ships,turn:1,phase:'hangar',journal:[],lastHexEntry:{},locks:{},scenario:{}};
 enableOperations(state);
 const shuttle=state.shuttles.find(c=>c.carrierId==='v');
 assert.equal(shuttle.stats.boxes,12);assert.equal(shuttle.stats.thrust,6);assert.equal(shuttle.stats.armour,4);
 applyHangar(state,x.v,{launch:[shuttle.id]});assert.equal(shuttle.status,'aboard');assert.equal(hangarOptions(state,x.v).autonomousShuttleOperation.completeTurn,2);
 state.turn=2;applyHangar(state,x.v,{});assert.equal(shuttle.status,'deployed');assert.equal(shuttle.launchedTurn,2);assert.equal(x.v.private_state.trial.autonomousShuttleOperation,undefined);
 state.turn=3;applyHangar(state,x.v,{recover:[shuttle.id]});assert.equal(shuttle.status,'deployed');
 state.turn=4;applyHangar(state,x.v,{});assert.equal(shuttle.status,'aboard');assert.equal(shuttle.recoveredTurn,4);
});

test('actual Battle Destroyer Flash damage uses advanced armour and First Ones exception',()=>{
 const {t}=setup(),d=t.condition.damage,sys='forward_structure';
 const young=applyFlashSystem({state:d,systemId:sys,damage:10,plasma:true,weaponCategory:'plasma'});
 assert.equal(young.state.tracks[sys].marked,5);
 const ancient=applyFlashSystem({state:d,systemId:sys,damage:10,plasma:true,weaponCategory:'plasma',attackerProfile:{firstOneTechnology:true}});
 assert.equal(ancient.state.tracks[sys].marked,8);
 const ballistic=applyFlashSystem({state:d,systemId:sys,damage:10,weaponCategory:'ballistic',adaptiveArmour:1});
 assert.equal(ballistic.state.tracks[sys].marked,2);
});
test('actual Battle Destroyer movement phase applies First Ones current without changing younger ship current',async()=>{
 const {initialiseMovementPhase}=await import('../shared/battle-movement-phase.mjs');
 const x=setup();x.v.speed=10;x.b.speed=10;
 // setup settled the first recharge already. Movement phase must settle a fresh turn.
 const t=x.v.private_state.trial,prepared=prepareVorlonAllocation({hull:h,trial:t,turn:2,condition:effectiveCondition(t,2)});
 x.v.private_state.trial={...t,vorlonPower:prepared.state,powerAllocation:prepared.allocation};
 x.b.private_state.trial.powerAllocation={turn:2,purchasedThrust:0,deactivated:[],reactorShutdown:false};
 const state={ships:x.ships,turn:2,phase:'jump_formation',mapEnvironment:'hyperspace',journal:[],locks:{},operations:false};
 const rolls=[20,7];initialiseMovementPhase(state,{next:(s,p)=>{s.phase=p;},checkVictory:()=>false,die:()=>rolls.shift()});
 assert.equal(rolls.length,0);assert.equal(x.v.speed,9);assert.equal(x.b.speed,8);
 assert.equal(x.v.facing,1);assert.equal(x.b.facing,3);
 assert.equal(state.hyperspaceCurrent.speedPercent,80);assert.equal(x.v.private_state.trial.hyperspaceCurrent.speedPercent,90);
});

test('source Battle Destroyer completes a normal guided combat turn through authoritative commands',async()=>{
 const {createBattle,executeBattle,requiredActors,battleView}=await import('../shared/automated-battle.mjs');
 const {runPassiveActions}=await import('../shared/battle-passive.mjs');
 const {activeShuttles,activeFighterFlights,shuttleCombatUnit}=await import('../shared/vorchan-operations.mjs');
 setClientBattleHulls([h]);
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const row=(hull,id,owner,q,facing)=>({id,label:hull.name,owner_id:owner,q,r:10,facing,speed:0,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:{},fighterComplement:[]}}});
 let s=createBattle([row(h,'v','p1',5,1),row(enemy,'b','p2',9,4)],players,'standard',{operations:true,combatFlow:'guided',scenario:{id:'vorlon-source-acceptance',terrain:'Clear Space',vorlonStartingChargePolicy:'full'}});
 assert.equal(capacitorCharge(s.ships[0].private_state.trial.vorlonPower),24);
 assert.equal(s.shuttles.filter(c=>c.carrierId==='v').length,2);
 const units=state=>[...state.ships,...activeShuttles(state).map(shuttleCombatUnit),...activeFighterFlights(state)].map(x=>({...x,sameHexPrevious:state.approaches?.[x.id]??{}}));
 let steps=0,attacked=false;const phases=new Set();
 while(s.status==='active'&&s.turn===1&&steps++<240){
  phases.add(s.phase);const actor=requiredActors(s)[0];assert.ok(actor,'No actor in '+s.phase);
  const view=battleView(s,actor);
  let command;
  runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}});
  assert.ok(command,'No default command in '+s.phase);
  if(s.phase==='power'&&actor==='p1')command={...command,shutdown:false};
  if(s.phase==='ew_commit'&&actor==='p1')command={...command,offensive:{b:4},adaptiveArmour:{particle:2}};
  if(s.phase==='fire_commit'&&actor==='p1'){
   command={...command,fire:{shots:[],vorlonOrders:[{id:'m',kind:'lightning',mountIds:['lightning_port','lightning_starboard'],role:'offensive',targetId:'b',order:1,mode:'Raking'},{id:'d',kind:'discharge',mountId:'discharge_forward',powerLevel:3,role:'offensive',targetId:'b',order:2,mode:'Raking'}]}};
   attacked=true;
  }
  try{s=executeBattle(JSON.parse(JSON.stringify(s)),actor,command,n=>s.phase==='initiative'&&n===20?(actor==='p1'?2:19):1);}catch(err){throw new Error(s.phase+' / '+actor+' / '+JSON.stringify(command)+': '+err.message,{cause:err});}
 }
 assert.ok(attacked,'Modern fire skipped: '+[...phases].join(', ')+'; '+JSON.stringify(s.ships[0].private_state.trial.powerAllocation));assert.ok(phases.has('movement'));assert.ok(phases.has('fire_resolution'));assert.ok(phases.has('hangar'));
 assert.equal(s.turn,2,'Complete turn without injecting phase or state');
 assert.equal(capacitorCharge(s.ships.find(x=>x.id==='v').private_state.trial.vorlonPower),14);
 assert.ok(Object.values(s.ships.find(x=>x.id==='b').private_state.trial.condition.damage.tracks).some(x=>x.marked>0));
});

test('default fleet battle explicitly starts capacitor hull at full charge',async()=>{
 const {createBattle}=await import('../shared/automated-battle.mjs');
 setClientBattleHulls([h]);
 const row=(hull,id,owner,q,facing)=>({id,label:hull.name,owner_id:owner,q,r:10,facing,speed:0,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:{},fighterComplement:[]}}});
 const state=createBattle([row(h,'v','p1',5,1),row(enemy,'b','p2',9,4)],[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 assert.equal(state.scenario.vorlonStartingChargePolicy,'full');
 assert.equal(capacitorCharge(state.ships[0].private_state.trial.vorlonPower),24);
 assert.equal(h.selectable,false);
});

test('advanced sensors retain the First Ones masking exception and ignore younger stealth',async()=>{
 const {sensorBypasses}=await import('../shared/advanced-defences.mjs');
 const x=setup();assert.equal(sensorBypasses(x.v,x.b),true);assert.equal(sensorBypasses(x.b,x.v),false);assert.equal(sensorBypasses(x.v,x.v),false);
});

test('actual Destroyer jump point uses 12 hex range and five stored energy; autonomy cannot sustain',async()=>{
 const {openJumpPoint,vortexClosure}=await import('../shared/jump-operations.mjs');
 const x=setup();x.v.q=5;x.v.r=10;x.v.label='Vorlon Battle Destroyer';x.v.private_state.trial.jump={readyTurn:1,powered:true};
 const state={ships:x.ships,turn:1,phase:'jump_formation',mapPreset:'standard',mapEnvironment:'normal-space',journal:[],jumpPoints:[]};
 assert.throws(()=>openJumpPoint(state,x.v,{q:18,r:10,facing:4},()=>{throw Error('Unexpected die');}),/permitted range/);
 openJumpPoint(state,x.v,{q:17,r:10,facing:4},()=>{throw Error('Intact jump engine needs no roll');});
 assert.equal(capacitorCharge(x.v.private_state.trial.vorlonPower),19);
 assert.equal(state.jumpPoints[0].activeTurn,2);
 state.turn=2;state.phase='vortex_closure';state.jumpPoints[0].status='open';
 vortexClosure(state,x.v,true);assert.equal(x.v.private_state.trial.jump.maintaining,true);
 x.v.private_state.trial.condition.damage.tracks.command.marked=16;
 assert.throws(()=>vortexClosure(state,x.v,true),/must close/);
 vortexClosure(state,x.v,false);assert.equal(state.jumpPoints[0].status,'closed');assert.equal(x.v.private_state.trial.jump.readyTurn,14);
});
test('actual capacitor damage and critical repair restore capacity and recharge but never spent energy',async()=>{
 const {resolveShipCritical}=await import('../shared/ship-condition.mjs');
 const {snapshotRepairTurn,commitRepairOrders}=await import('../shared/battle-self-repair.mjs');
 const x=setup();let t=x.v.private_state.trial;t.condition.damage.tracks.power_capacitor.marked=4;
 const c=resolveShipCritical(t,1,{systemId:'power_capacitor',kind:'damage',excess:0},20);
 assert.equal(c.result.total,24);assert.equal(c.trial.vorlonPower.capacitors.power_capacitor.intact,20);
 assert.equal(capacitorCharge(c.trial.vorlonPower),10);assert.equal(c.trial.vorlonPower.capacitors.power_capacitor.penalty,2);
 x.v.private_state.trial=c.trial;
 const state={ships:x.ships,turn:2,phase:'adjust',status:'active',journal:[]};
 snapshotRepairTurn(state);
 const old=x.v.private_state.trial.condition.repairCriticals.find(r=>r.systemId==='power_capacitor');assert.ok(old);
 commitRepairOrders(state,'p1',{shipId:'v',allocations:[{repairSystemId:'self_repair',systemId:'power_capacitor',boxes:3},{repairSystemId:'self_repair',criticalId:old.id,points:1}]});
 t=x.v.private_state.trial;
 assert.equal(t.condition.damage.tracks.power_capacitor.marked,1);assert.equal(t.vorlonPower.capacitors.power_capacitor.intact,23);assert.equal(t.vorlonPower.capacitors.power_capacitor.penalty,0);assert.equal(capacitorCharge(t.vorlonPower),10);
});
test('younger plasma, matter, EM and ballistic direct damage use the actual forward armour',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const x=setup(),state=x.t.condition.damage,base={state,attacker:x.b,target:x.v,incoming:'forward',locationRoll:16,damage:10};
 const hit=fields=>applyVorchanStandardVolley({...base,...fields}).state.tracks.forward_structure.marked;
 assert.equal(hit({plasma:true,weaponCategory:'plasma'}),5);
 assert.equal(hit({matter:true,weaponCategory:'matter'}),7);
 assert.equal(hit({weaponCategory:'ballistic'}),3);
 assert.equal(hit({weaponCategory:'electromagnetic-ignore'}),7);
 assert.equal(hit({attacker:x.v,plasma:true,weaponCategory:'plasma'}),8);
});

test('source Destroyer takes full advanced armour against younger fighter plasma but normal half armour from First Ones',async()=>{
 const {applyFighterShipVolley}=await import('../shared/fighter-ship-combat.mjs');
 const x=setup(),state=x.t.condition.damage,volley={damage:10,locationRoll:16,primaryRoll:16};
 const preview={weaponCategory:'plasma',direction:'forward',advancedDefence:{weaponCategory:'plasma',adaptiveArmour:{allocated:{}}}};
 assert.equal(applyFighterShipVolley(state,preview,volley).state.tracks.forward_structure.marked,5);
 assert.equal(applyFighterShipVolley(state,{...preview,firstOneWeapon:true},volley).state.tracks.forward_structure.marked,8);
 assert.equal(applyFighterShipVolley(state,{...preview,weaponCategory:'matter',advancedDefence:{...preview.advancedDefence,weaponCategory:'matter'}},volley).state.tracks.forward_structure.marked,7);
});
test('molecular deferred armour loss respects the First Ones exception',async()=>{
 const {queueStructureArmourLoss}=await import('../shared/deferred-structure-armour.mjs');
 const x=setup(),d=x.t.condition.damage,weapon={behaviour:{deferredStructureArmourReduction:true}};
 const input={weapon,attackId:'molecular',targetHull:h,incoming:'forward'};
 assert.equal(queueStructureArmourLoss(d,{...input,sourceHull:enemy}),d);
 assert.equal(queueStructureArmourLoss(d,{...input,sourceHull:h,weapon:{...weapon,technologyOrigin:'first-one'}}).pendingStructureArmourLoss[0].systemId,'forward_structure');
 assert.equal(queueStructureArmourLoss(d,{...input,sourceHull:h,weapon:{...weapon,technologyOrigin:'hybrid'}}),d);
});

// FO2: actual SCS track protection with explicit weapon origin and the optional
// hardened flag on a scoped test copy only. No registered ship data is changed.
test('FO2 source Destroyer retains half EM protection for explicit younger weapon on First One platform',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const x=setup(),state=x.t.condition.damage;
 const r=applyVorchanStandardVolley({state,attacker:x.v,target:x.b,damage:10,incoming:'forward',locationRoll:16,shock:true,weaponOrigin:'younger-race',weaponCategory:'electromagnetic'});
 assert.equal(r.state.tracks.forward_structure.marked,7);
 assert.equal(r.state.shockPowerLoss??0,0);
});
test('FO2 optional hardened protection at actual ship damage boundaries',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const {applyBeamPart}=await import('../shared/beam-damage.mjs');
 const x=setup(),state=x.t.condition.damage;
 setClientBattleHulls([{...h,hardenedAdvancedArmour:true}]);
 try{
  const common={state,incoming:'forward',locationRoll:16,damage:10,weaponOrigin:'first-one'};
  assert.equal(applyVorchanStandardVolley({...common,plasma:true,weaponCategory:'plasma'}).state.tracks.forward_structure.marked,5);
  assert.equal(applyVorchanStandardVolley({...common,matter:true,weaponCategory:'matter'}).state.tracks.forward_structure.marked,8);
  assert.equal(applyFlashSystem({state,systemId:'forward_structure',damage:15,adaptiveArmour:1,weaponCategory:'plasma',weaponOrigin:'first-one',plasma:true}).state.tracks.forward_structure.marked,3);
  const rake={state,damage:{raking:10,weaponCategory:'laser',weaponOrigin:'first-one'},part:{damage:10},location:{locationRoll:16},incoming:'forward',armourPaid:['forward_structure']};
  assert.equal(applyBeamPart(rake).state.tracks.forward_structure.marked,8);
 }finally{setClientBattleHulls([h]);}
});
test('FO2 piercing warhead retains ballistic armour bonus in each actual SCS path',async()=>{
 const {advancePiercingMissile}=await import('../shared/ballistic-piercing.mjs');
 const x=setup(),state=x.t.condition.damage,chartRoll=chart=>h.hitCharts[chart].find(([, ,token])=>token.endsWith('_structure'))?.[0];
 const charts=['forward','primary','aft'];
 const a={salvo:{id:'fo2-pierce',sourceId:'b',targetId:'v',ownerId:'p2',missileType:'P',weaponId:'class-s-missile-rack',technologyOrigin:'younger-race'},result:{hits:1},preview:{direction:'forward',defenderId:'p1',origin:x.b},piercingRolls:charts.map(chart=>({locationRoll:chartRoll(chart),discarded:[],primaryRoll:null}))};
 const r=advancePiercingMissile(a,state,{die:()=>{throw Error('Pinned SCS location dice required');}});
 assert.ok(r.trace.length>0);assert.equal(r.trace[0].armour,r.trace[0].currentArmour+2);assert.equal(r.trace[0].marked,Math.max(0,10-r.trace[0].armour));
});

test('FO2 hardened First One Shock uses half armour before structure power conversion on a real SCS track',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const x=setup(),state=x.t.condition.damage;
 setClientBattleHulls([{...h,hardenedAdvancedArmour:true}]);
 try{
  const r=applyVorchanStandardVolley({state,attacker:x.v,target:x.b,damage:10,incoming:'forward',locationRoll:16,shock:true,weaponOrigin:'first-one',weaponCategory:'electromagnetic'});
  assert.equal(r.trace[0].effectiveArmour,2);assert.equal(r.trace[0].convertedStructureDamage,8);assert.equal(r.powerLost,2);assert.equal(r.state.tracks.forward_structure.marked,0);
  const ordinary=applyVorchanStandardVolley({state,attacker:x.v,target:x.b,damage:10,incoming:'forward',locationRoll:16,shock:true,weaponOrigin:'hybrid',weaponCategory:'electromagnetic'});
  assert.equal(ordinary.state.tracks.forward_structure.marked,7);assert.equal(ordinary.state.shockPowerLoss??0,0);
 }finally{setClientBattleHulls([h]);}
});

test('FO4 fully destroyed devices remain offline across shield, command, capacitor and movement consumers until restored',async()=>{
 const {defenceState}=await import('../shared/advanced-defences.mjs');
 const x=setup({charge:12}),t=x.t,ids=['shield_forward_port','command','power_capacitor','forward_port_thrust'];
 for(const id of ids)t.condition.damage.tracks[id].marked=1;
 t.condition.selfRepair.restoring=[...ids];
 const n=projectTrial(t,2);x.v.private_state.trial=n;
 assert.ok(ids.every(id=>effectiveCondition(n,2).destroyedSystems.includes(id)));
 assert.equal(effectiveCondition(n,2).autonomous,true);
 assert.equal(defenceState(x.v,2).shields.find(s=>s.id==='shield_forward_port').strength,0);
 assert.equal(n.vorlonPower.capacitors.power_capacitor.intact,0);
 assert.equal(n.thrusterDamageBoxes.forward_port_thrust,h.scs.systems.find(s=>s.id==='forward_port_thrust').boxes);
 assert.equal(n.condition.damage.tracks.forward_port_thrust.marked,1);
 for(const id of ids)n.condition.damage.tracks[id].marked=0;
 n.condition.selfRepair.restoring=[];const restored=projectTrial(n,3);x.v.private_state.trial=restored;
 assert.ok(ids.every(id=>!effectiveCondition(restored,3).destroyedSystems.includes(id)));
 assert.equal(restored.vorlonPower.capacitors.power_capacitor.intact,24);
 assert.equal(restored.thrusterDamageBoxes.forward_port_thrust,0);
});
