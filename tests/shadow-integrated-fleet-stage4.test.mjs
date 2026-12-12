import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateBattle,SCENARIOS} from '../scripts/ai-battle-simulation.mjs';
import {aiShadowBombFire,aiShadowRecovery} from '../shared/battle-ai-shadow.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateFleet,fleetTotals,defaultFleetPosition} from '../shared/fleet-setup.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {hexDistance} from '../shared/phases.mjs';
const F='shadow-medium-fighter-v2-2e-sf',H=n=>'shadow-'+n+'-v2-2e-sf',players=['red','blue'].map(user_id=>({user_id,role:'player'}));
test('Shadow AI launch uses only identified targets, verified arc and validator; preserves ordinary weapons',()=>{
 const ownShip={id:'a',owner_id:'red',q:8,r:15,facing:1};
 const o={actorId:'red',ownShip,turn:1,mapPreset:'standard',enemies:[{id:'b',ownerId:'blue',q:13,r:15}],enemyFighters:[]};
 const baseline={type:'fire',fire:{shots:[{mountId:'slicer'}]}},options={shipId:'a',ready:true,maximum:7,range:10,arc:{start:300,end:60,coverageDegrees:120,verified:true}};
 const command=aiShadowBombFire(o,baseline,options,'b');
 assert.equal(command.fire.fighterBomb.count,7);assert.equal(physicalMountArc({shooter:ownShip,target:command.fire.fighterBomb,arc:options.arc}).allowed,true);assert.ok(hexDistance(ownShip,command.fire.fighterBomb)<=10);assert.deepEqual(command.fire.shots,baseline.fire.shots);assert.equal(baseline.fire.fighterBomb,undefined);
 assert.equal(aiShadowBombFire({...o,enemies:[{...o.enemies[0],contactOnly:true}]},baseline,options,'b'),baseline);
 assert.equal(aiShadowBombFire(o,baseline,{...options,maximum:0},'b'),baseline);
 assert.equal(aiShadowBombFire(o,baseline,options,'b',{validateOrder:()=>false}),baseline);
});
test('Shadow recovery budgets actual available diffuser capacity and does not choose unlinked or healthy fighters under fire',()=>{
 const o={actorId:'red',enemies:[{id:'b',ownerId:'blue',q:10,r:15}]},baseline={type:'hangar',loss:[]};
 const devices=[{systemId:'port',capacity:8},{systemId:'starboard',capacity:5}];
 const options=[{id:'a',transfer:8,devices},{id:'b',transfer:5,devices},{id:'c',transfer:5,devices},{id:'d',transfer:0,devices}];
 assert.deepEqual(aiShadowRecovery(o,baseline,options).shadowRecover,[{id:'a',device:'port'},{id:'b',device:'starboard'}]);
 assert.deepEqual(aiShadowRecovery({...o,enemies:[]},baseline,options).shadowRecover,[{id:'a',device:'port'},{id:'b',device:'starboard'},{id:'d',device:null}]);
 assert.deepEqual(baseline,{type:'hangar',loss:[]});
});
const entries=(ids,ownerId,side)=>ids.map((catalogId,i)=>({ownerId,catalogId,fighterFlights:{},...defaultFleetPosition(side,i,'standard','free')}));
test('mixed fleet purchases enforce per-hull limited deployment, shared uncommon cap and individual essence cost',()=>{
 const red=entries([H('cruiser'),H('carrier'),H('dreadnought'),H('destroyer'),H('scout')],'red',0),blue=entries(['centauri-octurion-v2-2e-sf'],'blue',1);
 red[0].fighterFlights={[F]:3};red[1].fighterFlights={[F]:13};red[2].fighterFlights={[F]:7};
 const legal=[...red,...blue];assert.equal(validateFleet(legal,players,'standard').length,6);
 assert.equal(fleetTotals(legal,players)[0].points,red.reduce((n,x)=>n+hullProfile(x.catalogId).combatPoints,0)+23*150);
 const bad=(id,count)=>[...entries(Array(count).fill(id),'red',0),...blue];
 for(const id of [H('carrier'),H('dreadnought')])assert.throws(()=>validateFleet(bad(id,3),players,'standard'),/Limited Deployment/);
 assert.throws(()=>validateFleet([...entries([H('destroyer'),H('scout'),'shadow-strike-destroyer-v4-2e-v4'],'red',0),...blue],players,'standard'),/Uncommon/);
 assert.throws(()=>validateFleet([{...red[1],fighterFlights:{[F]:25}},...blue],players,'standard'),/complement/);
 assert.throws(()=>validateFleet([{...red[3],fighterFlights:{[F]:1}},...blue],players,'standard'),/fighter|hangar/i);
 const state=createBattle(SCENARIOS['shadow-mixed-fleet'].rows(),players,'standard',{operations:true,combatFlow:'automatic',scenario:{vorlonStartingChargePolicy:'full'}});
 assert.equal(state.ships.length,8);
 for(const u of state.ships.filter(x=>x.owner_id==='red'&&x.public_state.fighterFlights[F]))assert.equal(u.private_state.trial.condition.damage.shadowBombs.purchased,u.public_state.fighterFlights[F]);
 assert.doesNotThrow(()=>battleView(JSON.parse(JSON.stringify(state)),'red'));assert.doesNotThrow(()=>battleView(JSON.parse(JSON.stringify(state)),'blue'));
});
for(const [name,capacity] of [['shadow-cruiser',6],['shadow-carrier',24],['shadow-dreadnought',12],['shadow-mixed-fleet',12],['shadow-destroyer-screen',0]]){
 test(name+' completes production battle turns with real registered ships',()=>{
  const result=simulateBattle(name,{seed:42,turnLimit:2,actionLimit:8000,modes:{red:'basic',blue:'basic'}});
  console.log('SHADOW_STAGE4 '+JSON.stringify(result));
  assert.equal(result.error,null,JSON.stringify(result));assert.ok(['finished','turn-limit'].includes(result.stop));assert.ok(result.completedTurns>=1);assert.deepEqual(result.offBoardLive,[]);
  assert.ok(result.sides.red.shots>0,'Shadow ship weapons must fire');
  if(capacity){assert.equal(result.sides.red.shadowBombLaunches,capacity,'purchased essence must launch through the production policy');assert.ok(result.shadowFlights.every(f=>f.count<=6));assert.equal(new Set(result.shadowFlights.map(f=>f.id)).size,result.shadowFlights.length);}
 });
}
