import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeResearchStep,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie} from '../scripts/ai-battle-simulation.mjs';
import {autonomousContext,validateAutonomousScenario,scenarioAutonomousOwners} from '../shared/shadow-autonomous-scenario.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {activeFighterFlights} from '../shared/vorchan-operations.mjs';
import {livingShipOwners} from '../shared/battle-state-access.mjs';
const players=['red','blue'].map(user_id=>({user_id,role:'player'}));
const flight={ownerId:'blue',count:2,q:10,r:15,facing:4,speed:0};
const config={agreed:true,flights:[flight]};
const row=()=>SCENARIOS.stationary.rows()[0];
const make=(cfg=config,rows=[row()])=>createBattle(rows,players,'standard',{operations:true,combatFlow:'automatic',initialDie:seededDie(51),scenario:{vorlonStartingChargePolicy:'full',...(cfg===null?{}:{shadowAutonomousScenario:cfg})}});
test('autonomous setup requires agreement, known owner, legal positions and counts',()=>{
 assert.equal(validateAutonomousScenario(config,players,'standard')[0].flightId,'shadow-autonomous:1');
 for(const f of [{...flight,count:7},{...flight,ownerId:'intruder'},{...flight,q:-100},{...flight,speed:11},{...flight,facing:6},{...flight,carrierId:'r1'}])assert.throws(()=>validateAutonomousScenario({agreed:true,flights:[f]},players,'standard'));
 assert.throws(()=>validateAutonomousScenario({...config,agreed:false},players,'standard'));
 assert.equal(autonomousContext({privateFleets:true}),false);assert.equal(autonomousContext({deploymentMode:'meeting'}),false);assert.equal(autonomousContext({environment:'hyperspace'}),false);
 assert.throws(()=>make(null));assert.equal(make(null,SCENARIOS.stationary.rows()).shadowAutonomousDeployment,undefined);
});
test('independent fighters are purchased and deployed without carrier or structure tracks',()=>{
 const s=make(),f=s.fighterFlights.find(x=>x.scenarioDeployed);assert.ok(f);
 assert.equal(f.carrierId,null);assert.equal(f.structureLinks,0);assert.equal(f.fighters.length,2);assert.ok(f.fighters.every(x=>!x.shadowBombLink&&x.shadowDiffuser.tendrils.length===2));
 assert.equal(s.scenario.shadowAutonomousFighters.points.blue,300);assert.equal(s.scenario.shadowAutonomousScenario,undefined);
 assert.equal(fighterOperationalStats(f).initiativeBonus,17);assert.equal(fighterOperationalStats(f).offensiveBonus,6);assert.equal(activeFighterFlights(s).length,1);
 assert.deepEqual(requiredActors(s),['red']);assert.deepEqual(new Set(livingShipOwners(s)),new Set(['red','blue']));
 assert.equal(battleView(s,'blue').fighterFlights.find(x=>x.id===f.id).combatPoints,300);
 const reload=JSON.parse(JSON.stringify(s));assert.deepEqual(scenarioAutonomousOwners(reload),['blue']);
});
test('shipless Shadow side receives real initiative, movement, orders and defensive commands through a complete turn',()=>{
 const die=seededDie(71);let s=make(),steps=0;const phases=new Set();let initiative;
 while(s.status==='active'&&s.turn===1&&steps++<250){
  const actor=requiredActors(s)[0];assert.ok(actor,'No required actor at '+s.phase);
  if(actor==='blue')phases.add(s.phase);
  s=executeResearchStep({...s,journal:[]},actor,null,die);
  initiative??=s.fighterFlights.find(x=>x.scenarioDeployed)?.initiative;
  s=JSON.parse(JSON.stringify(s));
 }
 assert.ok(steps<250);assert.equal(s.turn,2);assert.equal(s.status,'active');
 assert.equal(initiative.printedBonus,17);assert.equal(initiative.modifiers.launch,0);
 for(const phase of ['initiative','movement','fighter_orders','fire_resolution'])assert.ok(phases.has(phase),'Missing '+phase);
});
test('loss of the last autonomous fighters ends the scenario; losing ships alone does not',()=>{
 const s=make();const f=s.fighterFlights.find(x=>x.scenarioDeployed);
 f.fighters.forEach(x=>{x.destroyed=true;});assert.deepEqual(scenarioAutonomousOwners(s),[]);
 const next=executeResearchStep(s,'red',null,seededDie(9));assert.equal(next.status,'finished');assert.equal(next.winner,'red');
 const mixed=make(config,SCENARIOS.stationary.rows());const blue=mixed.ships.find(x=>x.owner_id==='blue');blue.withdrawn=true;
 assert.deepEqual(new Set(livingShipOwners(mixed)),new Set(['red','blue']));
 const still=executeResearchStep(mixed,'red',null,seededDie(18));assert.equal(still.status,'active');
});
