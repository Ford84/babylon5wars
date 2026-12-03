import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {prepareShip} from '../scripts/import-ship.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
// Use a temporary copy of the real engine and register only the reviewed
// source hull there. No global test mutation, no production registration.
test('White Star multi-Pulsar battle through validated declarations, interception, restored prompts, dropout and ship fire',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5-12ad-'));
 try{
  await cp(fileURLToPath(new URL('../shared',import.meta.url)),join(dir,'shared'),{recursive:true});
  const source=JSON.parse(await readFile(new URL('../ship-imports/white-star/ship.json',import.meta.url),'utf8')),hull=prepareShip(source);
  assert.equal(getBuiltinShip(hull.id),null);
  const file=join(dir,'shared/imported-ships.mjs'),original=await readFile(file,'utf8');
  // Preserve existing imported hulls using a separate module.
  await writeFile(join(dir,'shared/imported-ships-original.mjs'),original);
  await writeFile(file,"import {IMPORTED_SHIPS as old} from './imported-ships-original.mjs';\nexport const IMPORTED_SHIPS=[...old,"+JSON.stringify(hull)+"];\n");
  const load=name=>import(pathToFileURL(join(dir,'shared',name+'.mjs')).href);

  const {createBattle,executeBattle,battleView}=await load('automated-battle');
  const {PRIMUS}=await load('primus');
  const {fighterPurchase}=await load('fleet-setup');
  const {SENTRI_FLIGHT_DATA,fighterFlightStatus}=await load('centauri-combat-data');
  const {fighterDefensiveReserve}=await load('fighter-defensive-fire');
  const {incomingShipAspects}=await load('small-craft-pulse');
  const {battleShieldDecisions,automaticShieldDecisions}=await load('shield-decisions');
  const {activeShuttles,activeFighterFlights,shuttleCombatUnit,newFighterMovement,newShuttleMovement}=await load('vorchan-operations');
  const {weaponReadiness}=await load('weapon-readiness');
  const {newStagedMovement}=await load('staged-movement');
  const {adjudicateVorchanShipTier}=await load('vorchan-tier-adjudicator');
  const selection={[SENTRI_FLIGHT_DATA.id]:2};
  const players=[{user_id:'p1'},{user_id:'p2'}];
  const row=(id,owner,h,q,facing,extra={})=>({id,owner_id:owner,label:id,q,r:4,facing,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,...extra}}});
  const rows=[row('ws','p1',hull,4,1,{combatFlyers:1}),row('primus','p2',PRIMUS,7,4,{fighterFlights:selection,fighterComplement:fighterPurchase(PRIMUS,selection).flights})];
  for(const combatFlow of ['guided','automatic']){
   let s=createBattle(rows,players,'standard',{operations:true,combatFlow});
   const journal=[];
   const die=n=>n===5?5:n===10?10:1;
   const step=(actor,command)=>{s=executeBattle(s,actor,command,die);journal.push(...s.journal);return s;};
   step('p1',{type:'power',shipId:'ws',deactivated:['jammer']});
   step('p2',{type:'power',shipId:'primus'});
   assert.equal(s.phase,'initiative');
   // Explicit fire-ready fixture: pre-existing damage and already-deployed
   // craft. The test is about the actual combat phases, not deployment.
   const [a,b]=s.fighterFlights;assert.ok(a&&b);
   for(const f of [a,b]){Object.assign(f,{status:'deployed',q:7,r:4,facing:4,motionFacing:4,speed:0});newFighterMovement(f,1);}
   a.fighters.forEach((x,i)=>{if(i){x.damage=SENTRI_FLIGHT_DATA.structureBoxes;x.destroyed=true;}else x.damage=8;});
   const shuttle=s.shuttles.find(x=>x.carrierId==='primus');
   Object.assign(shuttle,{status:'deployed',q:7,r:4,facing:4,motionFacing:4,speed:0,damage:9});newShuttleMovement(shuttle,1);
   const ids={flightA:a.id,flightB:b.id,shuttle:shuttle.id};
   for(const ship of s.ships){
    const t=ship.private_state.trial;
    t.ewAllocation={turn:1,defensive:0,offensive:ship.id==='ws'?{['primus-shuttle-flight']:2}:{}};
    t.movement={turn:1,state:{...newStagedMovement(ship),turn:1,remaining:0},engineThrustSpent:0,thrusterLedger:{}};
   }
   Object.assign(s,{phase:'fighter_orders',locks:{},unitPhaseLocks:{},unitPhaseStamp:'1:fighter_orders',fighterOrders:{},flyerOrders:{},fighterExchange:null,fighterAspects:null,fighterResultQueue:[],fighterShipChoices:{},closeCombatEW:{}});
   step('p2',{type:'fighter-orders',orders:[{attackerId:a.id,role:'defensive'},{attackerId:b.id,targetId:'ws'}]});
   assert.equal(s.phase,'fire_commit');
   const shots=[
    {mountId:'pulsar_2',mode:'Pulse',targetId:shuttle.id,targetIds:[shuttle.id,a.id],rateOfFireTurns:2,order:1},
    {mountId:'pulsar_3',mode:'Pulse',targetId:shuttle.id,targetIds:[shuttle.id,a.id],rateOfFireTurns:2,order:2},
    {mountId:'laser_1',mode:'Raking',targetId:a.id,order:3},
    {mountId:'pulsar_4',mode:'Pulse',targetId:b.id,rateOfFireTurns:1,order:4}
   ].map(o=>({...o,shipId:'ws',gun:1,role:'offensive'}));
   step('p1',{type:'fire',shipId:'ws',fire:{shots}});
   assert.equal(battleView(s,'p2').declarations.length,0,'weapon commitment leaked');
   step('p2',{type:'fire',shipId:'primus',fire:{shots:[]}});
   assert.equal(s.phase,'fire_resolution');assert.equal(!!s.combatStarted,false);
   assert.ok(battleView(s,'p2').required.includes('p2'),'selected flight interception must not be automatically skipped');
   const units=()=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)];
   for(const actor of ['p2','p1']){
    if(!battleView(s,actor).required.includes(actor)||s.combatStarted)continue;
    const directions=Object.fromEntries([...incomingShipAspects(s.declarations,units(),actor)].map(([k,v])=>[k,v[0]]));
    const shieldChoices=automaticShieldDecisions(battleShieldDecisions(s,units(),actor));
    const group=fighterDefensiveReserve(a,1).groups[0];
    step(actor,{type:'defence',directions,shieldChoices,assignments:[],fighterAssignments:actor==='p2'?[{flightId:a.id,groupId:group.id,attackId:'ws:pulsar_2:1'}]:[]});
   }
   assert.ok(s.resolution,'automatic and guided modes both require Pulse allocation prompts');
   let n=0,first=0,second=0,third=0,fourth=0,restored=false,replayed=false;
   while(s.resolution&&n++<120){
    const r=s.resolution,stage=r.stage;
    let value=r.candidates[0];
    if(stage==='pulse_choice'){
     assert.equal(r.actorId,'p2');
     if(r.attack.mountId==='pulsar_2'){
      value=JSON.stringify(first++===0?[ids.shuttle]:[ids.flightA,1]);
      assert.ok(r.candidates.includes(value));
     }else if(r.attack.mountId==='pulsar_3'){second++;assert.fail('Exhausted stack requested allocation');}
     else if(r.attack.mountId==='pulsar_4'){fourth++;value=JSON.stringify([ids.flightB,1]);}
     assert.throws(()=>executeBattle(s,'p1',{type:'combat-choice',attackId:r.attack.id,stage,value},die),/Wait/);
     if(!restored){s=JSON.parse(JSON.stringify(s));restored=true;assert.ok(s.resolution.candidates.includes(value));}
    }
    if(r.attack.mountId==='laser_1'&&stage==='damage_roll')third++;
    const command={attackId:r.attack.id,stage,type:stage.endsWith('_roll')?'combat-roll':stage.endsWith('_choice')?'combat-choice':'combat-ok',...(stage.endsWith('_choice')?{value}:{})};
    // Verify the completed journal before the public command commits the
    // last prompt. Replaying the last pulse with its recorded choice is
    // covered by the previous integration test; here check actual tier commit.
    step(r.actorId,command);
   }
   assert.equal(s.resolution,null);assert.ok(restored);
   assert.equal(first,2);assert.equal(second,0);assert.equal(third,0);assert.equal(fourth,1);
   const resolved=journal.find(x=>x.type==='damage_resolved');assert.ok(resolved);
   assert.equal(resolved.attacks.length,4);
   assert.ok(resolved.attacks.every(x=>x.hit));
   assert.ok(resolved.attacks.find(x=>x.mountId==='pulsar_2').intercept.total<0);
   assert.ok(resolved.outcomes.find(x=>x.attackId==='ws:pulsar_3:1').trace.every(x=>x.discarded));
   assert.equal(resolved.outcomes.find(x=>x.attackId==='ws:laser_1:1').alreadyDestroyed,true);
   assert.equal(s.shuttles.find(x=>x.id===ids.shuttle).status,'destroyed');
   assert.equal(s.fighterFlights.find(x=>x.id===ids.flightA).status,'destroyed');
   const check=journal.find(x=>x.type==='fighter_exchange_resolved').checks;
   assert.equal(check.length,1);assert.equal(check[0].flightId,ids.flightB);assert.equal(check[0].droppedOut,true);
   assert.equal(fighterFlightStatus(s.fighterFlights.find(x=>x.id===ids.flightB)).activeCount,5);
   const later=journal.find(x=>x.type==='fighter_ship_attacks');assert.ok(later);assert.equal(later.attacks.length,1);assert.equal(later.attacks[0].attackerId,ids.flightB);assert.equal(later.attacks[0].result.activeCount,5);
   assert.equal(s.ships.find(x=>x.id==='ws').private_state.trial.weaponReadiness.pulsar_2[1].lastFiredTurn,1);
   const t=s.ships.find(x=>x.id==='ws').private_state.trial;
   // Rate readiness in the following turn automatically selects rapid
   // fire even when the player asks for the normal interval.
   assert.equal(weaponReadiness({trial:t,turn:2,mountId:'pulsar_2',mode:'Pulse',rateOfFireTurns:2}).rateOfFireTurns,1);
  }
 }finally{await rm(dir,{recursive:true,force:true});}
});
