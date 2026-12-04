import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateFleet,fleetTotals,fighterPurchase} from '../shared/fleet-setup.mjs';
import {SENTRI_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit,currentMover} from '../shared/vorchan-operations.mjs';
import {incomingShipAspects} from '../shared/small-craft-pulse.mjs';
import {battleShieldDecisions,automaticShieldDecisions} from '../shared/shield-decisions.mjs';
import {facingDirections,checkMountArc} from '../shared/weapon-targeting.mjs';
import {effectiveCondition} from '../shared/ship-condition.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {combatFlyerTargeting} from '../shared/flyer-fire.mjs';
import {isCombatFlyer} from '../shared/flyer-shuttle.mjs';
const wsId='minbari-white-star-v3-2e-sf';
const players=[{user_id:'p1'},{user_id:'p2'}];
function fixture(enemyId,flyers=1,fighters=0,speed=1,ownId=wsId){
 const entries=validateFleet([{ownerId:'p1',catalogId:ownId,q:4,r:4,facing:1,speed,combatFlyers:flyers,fighterFlights:{}},{ownerId:'p2',catalogId:enemyId,q:10,r:4,facing:4,speed,fighterFlights:fighters?{[SENTRI_FLIGHT_DATA.id]:fighters}:{}}],players,'standard');
 const rows=entries.map((x,i)=>{const h=getBuiltinShip(x.catalogId);return {id:i?'enemy':'ws',label:h.name,owner_id:x.ownerId,q:x.q,r:x.r,facing:x.facing,speed:x.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,combatFlyers:x.combatFlyers??0,fighterFlights:x.fighterFlights,fighterComplement:fighterPurchase(h,x.fighterFlights).flights}}};});
 return {rows,entries};
}
function run(enemyId,{flow='guided',flyers=1,fighters=0,speed=1,passive=false,repairFixture=false,ownId=wsId,repairId='test_repair'}={}){
 const {rows,entries}=fixture(enemyId,flyers,fighters,speed,ownId);
 const members=players.map(p=>({...p,...(passive&&p.user_id==='p2'?{role:'passive'}:{})}));
 let s=createBattle(rows,members,'standard',{operations:true,combatFlow:flow,...(passive?{passivePlayerId:'p2'}:{})}),journal=[],steps=0;
 // Test-only damage incurred after turn one's authoritative snapshot.
 if(repairFixture)s.ships.find(x=>x.id==='ws').private_state.trial.condition.damage.tracks.primary_structure.marked=2;
 assert.equal(fleetTotals(entries,players)[0].points,getBuiltinShip(ownId).combatPoints+70*flyers);
 assert.equal(s.shuttles.filter(x=>x.carrierId==='ws').length,flyers);
 const dieFor=(actor,phase)=>n=>phase==='initiative'&&n===20?(actor==='p1'?2:19):n===20?1:1;
 while(s.turn<=2&&s.status==='active'&&steps++<400){
  const actor=requiredActors(s)[0],view=battleView(s,actor);
  assert.ok(actor,'No required actor in '+s.phase);
  const ship=s.ships.find(x=>x.owner_id===actor),enemy=s.ships.find(x=>x.owner_id!==actor),t=ship.private_state.trial;
  const units=[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]||{}}));
  let command;
  if(s.phase==='power')command={type:'power',shipId:ship.id,deactivated:actor==='p1'?['jammer']:[]};
  else if(s.phase==='initiative'){const u=[ship,...activeShuttles(s).filter(x=>x.owner_id===actor),...activeFighterFlights(s).filter(x=>x.owner_id===actor)].find(x=>(x.kind?x.initiative:x.private_state.trial.initiative)?.turn!==s.turn);command={type:'initiative',unitId:u.id};}
  else if(s.phase==='ew_commit')command={type:'ew',shipId:ship.id,offensive:{[enemy.id]:actor==='p1'?6:0},defensive:0};
  else if(s.phase==='jump_formation')command={type:'jump',shipId:ship.id,open:false};
  else if(s.phase==='movement'){const m=currentMover(s),remaining=m.kind?m.movement.remaining:m.private_state.trial.movement.state.remaining;command=remaining?{type:'move',action:m.kind?{type:'advance'}:{type:'advance',hexes:remaining}}:{type:'movement-done'};}
  else if(s.phase==='combat_pivot')command={type:'combat-pivot-done'};
  else if(s.phase==='close_combat_ew')command={type:'close-combat-ew',shipId:ship.id,allocation:{}};
  else if(s.phase==='fighter_orders'){
   const orders=activeFighterFlights(s).filter(x=>x.owner_id===actor).filter(x=>fighterShipPreview(x,enemy,{turn:s.turn}).allowed).map(x=>({attackerId:x.id,targetId:enemy.id}));
   const flyerOrders=activeShuttles(s).filter(x=>x.owner_id===actor&&isCombatFlyer(x)).filter(x=>combatFlyerTargeting(x,enemy,{gun:1,turn:s.turn}).allowed).map(x=>({attackerId:x.id,targetId:enemy.id,gun:1}));
   command={type:'fighter-orders',orders,flyerOrders};
  }else if(s.phase==='fire_commit'){
   const target=s.turn===2&&actor==='p1'?activeFighterFlights(s).find(x=>x.owner_id!==actor)||enemy:enemy;
   const h=getBuiltinShip(t.libraryId),m=h.weaponMounts.find(x=>x.id==='pulsar_2');
   const shots=actor==='p1'&&m&&checkMountArc({shooter:ship,target,arc:m.arc}).allowed?[{shipId:ship.id,targetId:target.id,mountId:m.id,gun:1,role:'offensive',mode:'Pulse',rateOfFireTurns:2,order:1}]:[];
   command={type:'fire',shipId:ship.id,fire:{shots}};
  }else if(s.phase==='fire_resolution'&&s.resolution){
   const r=s.resolution;command={attackId:r.attack.id,stage:r.stage,type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_choice')?'combat-choice':'combat-ok',...(r.stage.endsWith('_choice')?{value:r.candidates[0]}:{})};
  }else if(s.phase==='fire_resolution'&&!s.combatStarted){
   const directions=Object.fromEntries([...incomingShipAspects(s.declarations,units,actor)].map(([k,v])=>[k,v[0]]));
   for(const o of [...Object.values(s.fighterOrders||{}).flat(),...Object.values(s.flyerOrders||{}).flat()]){const a=units.find(x=>x.id===o.attackerId),b=units.find(x=>x.id===o.targetId);if(!a||!b||b.owner_id!==actor)continue;const f=facingDirections(a,b,{sameHexPrevious:a.sameHexPrevious?.[b.id]});if(f.requiresChoice)directions[a.id+':'+b.id]=f.choices[0];}
   command={type:'defence',assignments:[],directions,shieldChoices:automaticShieldDecisions(battleShieldDecisions(s,units,actor))};
  }else if(s.phase==='fire_resolution'){command={type:'damage-choice',attackId:s.pending[0].attackId,value:s.pending[0].choices[0]};}
  else if(s.phase==='fighter_aspect')command={type:'fighter-aspect',direction:view.fighterAspect.choices[0]};
  else if(s.phase==='fighter_attack_result')command={type:'fighter-attack-ok',attackId:view.fighterAttackResult.attackId};
  else if(s.phase==='fighter_damage')command={type:'fighter-damage',slot:view.fighterDamage.slots[0]};
  else if(s.phase==='fighter_ship_damage')command={type:'fighter-ship-damage',choice:view.fighterShipPending.choices[0]};
  else if(s.phase==='critical_resolution'){const r=s.criticalResolution;command={type:r.stage.endsWith('_roll')?'critical-roll':'critical-ok',stage:r.stage,checkId:r.check.id};}
  else if(s.phase==='vortex_closure')command={type:'vortex',shipId:ship.id,maintain:false};
  else if(s.phase==='hangar'){const o=view.hangars[ship.id];command={type:'hangar',shipId:ship.id,loss:o.lossOptions.slice(0,o.lossRequired).map(x=>x.id),...(s.turn===1&&actor==='p1'&&flyers?{launch:o.aboard.slice(0,1)}:{}),...(s.turn===1&&actor==='p2'&&fighters?{launchFighters:o.fighterAboard.slice(0,1).map(x=>x.id)}:{})};}
  else if(s.phase==='link_unlink')command={type:'tractor-orders'};
  else if(s.phase==='adjust'&&repairFixture){assert.equal(s.turn,2,'turn-one damage is not repairable on turn one');assert.equal(actor,'p1');assert.deepEqual(battleView(s,'p2').selfRepairOptions,[]);const o=view.selfRepairOptions.find(x=>x.shipId==='ws');assert.equal(o.systems[0].targets.find(x=>x.systemId==='primary_structure').boxes,2);command={type:'self-repair',shipId:'ws',allocations:[{repairSystemId:repairId,systemId:'primary_structure',boxes:2}]};}
  else assert.fail('Unexpected phase '+s.phase);
  try{s=executeBattle(JSON.parse(JSON.stringify(s)),actor,command,dieFor(actor,s.phase));journal.push(...s.journal);}catch(e){throw Error('Turn '+s.turn+' '+s.phase+' '+actor+' '+JSON.stringify(command)+': '+e.message,{cause:e});}
 }
 assert.equal(s.turn,3,'two whole turns must finish');assert.equal(s.phase,'power');assert.ok(steps<400);
 assert.ok(journal.some(x=>x.type==='ship_moved')===!!speed);
 assert.ok(journal.filter(x=>x.type==='damage_resolved').length>=2);
 const attacks=journal.filter(x=>x.type==='damage_resolved').flatMap(x=>x.attacks);
 assert.ok(attacks.some(a=>a.mountId==='pulsar_2'&&a.rateOfFireTurns===2&&a.hit));
 assert.ok(attacks.some(a=>a.mountId==='pulsar_2'&&a.rateOfFireTurns===1&&a.hit));
 if(flyers){assert.ok(journal.some(x=>x.type==='shuttle_launched'));assert.ok(journal.some(x=>x.type==='fighter_ship_attacks'&&x.attacks.some(a=>a.attackerId?.includes('flyer'))));}
 if(fighters&&!passive){assert.ok(journal.some(x=>x.type==='fighter_flight_launched'));assert.ok(attacks.some(a=>a.pulseStack));assert.ok(journal.some(x=>x.type==='fighter_ship_attacks'&&x.attacks.some(a=>a.attackerId?.includes('flight'))));}
 return {s,journal};
}
test('White Star vs Primus from actual fleet setup: two full guided turns with launch, movement, Pulsars and small craft attacks',()=>run('centauri-primus-v3-2e-sf',{fighters:1}));
test('White Star vs Vorchan from actual fleet setup: two automatic turns, no free Flyers',()=>run('centauri-vorchan-v3-2e-sf',{flyers:0,flow:'automatic'}));

// Synthetic capability injected into the existing hull only for this regression;
// no new production record is registered or enabled.
test('repair timing in the actual two-turn battle controller, including persisted damage and owner-only choices',()=>{
 const systems=getBuiltinShip(wsId).scs.systems;
 const repair={id:'test_repair',kind:'self-repair',section:'primary',boxes:6,armour:5,verified:true,repairRate:3};
 systems.push(repair);
 try{
  const {s,journal}=run('centauri-vorchan-v3-2e-sf',{flyers:0,flow:'automatic',repairFixture:true});
  const entries=journal.filter(x=>x.type==='self_repair_committed');
  assert.equal(entries.length,1);assert.equal(entries[0].turn,2);assert.equal(entries[0].phase,'adjust');
  const turn2=journal.filter(x=>x.turn===2);assert.ok(turn2.findIndex(x=>x.type==='critical_checks')<turn2.findIndex(x=>x.type==='self_repair_committed'));
  const condition=s.ships.find(x=>x.id==='ws').private_state.trial.condition;
  assert.equal(condition.damage.tracks.primary_structure.marked,0);assert.equal(condition.selfRepair.spent.test_repair,2);assert.equal(condition.selfRepair.turn,3);
 }finally{systems.pop();}
});

test('actual Command White Star vs Scout White Star: two complete automatic turns and repair in Adjust Ship Systems',()=>{
 const {s,journal}=run('minbari-white-star-scout-v15-r1',{ownId:'minbari-white-star-command-v2-2e-sf',repairId:'self_repair',flyers:1,flow:'automatic',repairFixture:true});
 const repairs=journal.filter(x=>x.type==='self_repair_committed');assert.equal(repairs.length,1);assert.equal(repairs[0].turn,2);
 assert.equal(s.ships[0].private_state.trial.condition.selfRepair.spent.self_repair,2);assert.equal(s.ships[0].private_state.trial.condition.damage.tracks.primary_structure.marked,0);
 assert.equal(s.ships[1].private_state.trial.condition.selfRepair,undefined);
});
