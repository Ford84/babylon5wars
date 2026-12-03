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
test('registered White Star tows disabled Mograth through real movement and power reducers',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5-12d-'));
 try{
  await cp(fileURLToPath(new URL('../shared',import.meta.url)),join(dir,'shared'),{recursive:true});
  const source=JSON.parse(await readFile(new URL('../ship-imports/white-star/ship.json',import.meta.url),'utf8')),hull=prepareShip(source);
  assert.equal(getBuiltinShip(hull.id),null);
  const file=join(dir,'shared/imported-ships.mjs'),original=await readFile(file,'utf8');
  // Preserve existing imported hulls using a separate module.
  await writeFile(join(dir,'shared/imported-ships-original.mjs'),original);
  await writeFile(file,"import {IMPORTED_SHIPS as old} from './imported-ships-original.mjs';\nexport const IMPORTED_SHIPS=[...old,"+JSON.stringify(hull)+"];\n");
  const load=name=>import(pathToFileURL(join(dir,'shared',name+'.mjs')).href);
  const {hullProfile}=await load('hull-registry'),{VORCHAN_LIBRARY_RECORD:LIB}=await load('vorchan-trial-library');
  const {initialWeaponHistory,resolveVorchanShipFire}=await load('weapon-resolution');
  const {newCondition,projectTrial}=await load('ship-condition');
  const {initialiseAdvancedState,prepareShipPower,finishAdvancedPowerTurn}=await load('advanced-ship-state');
  const {commitAdvancedFire}=await load('advanced-fire-resolution');
  const {beginGuidedCombat,advanceGuidedCombat}=await load('guided-combat');
  const {adjudicateVorchanShipTier}=await load('vorchan-tier-adjudicator');
  const {validateFireDeclaration}=await load('fire-orders');
  const {newStagedMovement}=await load('staged-movement');
  const make=(id,owner,libraryId,q,facing)=>{const h=hullProfile(libraryId),t={libraryId,condition:newCondition(libraryId),weaponReadiness:initialWeaponHistory(1,libraryId),advancedSystems:initialiseAdvancedState(h),destroyedSystems:[],powerAllocation:{turn:1,deactivated:[],purchasedThrust:0},ewAllocation:{turn:1,offensive:{},defensive:0}};for(const guns of Object.values(t.weaponReadiness))for(const x of Object.values(guns)){x.lastFiredTurn=-2;x.lastActivatedTurn=-1;}return {id,owner_id:owner,label:id,q,r:4,speed:0,facing,public_state:{libraryId},private_state:{trial:projectTrial(t,1)}};};
  const {MOGRATH}=await load('mograth');const ws=make('ws','p1',hull.id,4,1),enemy=make('v','p2',MOGRATH.id,4,1);

  const {tractorOptions,beginTractorPhase,commitTractorOrders,resolveTractorOrders,refreshTractorLinks}=await load('battle-tractors');
  const {initialiseMovementPhase}=await load('battle-movement-phase');
  const {movementOptions}=await load('movement-options');
  const {handleMovement}=await load('battle-command-movement');
  const {effectiveCondition}=await load('ship-condition');
  const t=ws.private_state.trial,et=enemy.private_state.trial;
  ws.speed=enemy.speed=2;
  et.condition.damage.tracks.engine.marked=MOGRATH.scs.systems.find(x=>x.id==='engine').boxes;
  const deactivated=['laser_1','jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'];
  const power=prepareShipPower({hull,trial:{...t,powerAllocation:null},turn:1,deactivated,tractorReserve:{tractor:15}});
  Object.assign(t,{powerAllocation:power.allocation,advancedSystems:power.advancedSystems});
  const state={turn:1,phase:'link_unlink',ships:[ws,enemy],shuttles:[],fighterFlights:[],operations:true,journal:[],approaches:{},lastHexEntry:{},jumpPoints:[],mapPreset:'standard',unitLocks:{},unitMoveOrder:['ws','v']};
  assert.equal(beginTractorPhase(state),true);
  const o=tractorOptions(state,'p1').find(x=>x.beamId==='tractor'),choice=o.choices.find(x=>x.targetId==='v');
  assert.equal(choice.resistingPower,15);assert.equal(choice.needsConsent,false);
  commitTractorOrders(state,'p1',{attach:[{sourceId:'ws',beamId:'tractor',targetId:'v'}]});
  commitTractorOrders(state,'p2',{});
  resolveTractorOrders(state);
  assert.equal(state.tractorLinks.length,1);assert.equal(state.tractorLinks[0].requiredPower,15);
  ws.private_state.trial=finishAdvancedPowerTurn(t,1);
  state.turn=2;
  const next=prepareShipPower({hull,trial:ws.private_state.trial,turn:2,deactivated,tractorReserve:{tractor:15}});
  Object.assign(ws.private_state.trial,{powerAllocation:next.allocation,advancedSystems:next.advancedSystems});
  et.powerAllocation={turn:2,deactivated:[],purchasedThrust:0,reactorShutdown:false,ewPower:0};
  refreshTractorLinks(state,{checkPower:true,sourceId:'ws'});assert.equal(state.tractorLinks.length,1);
  initialiseMovementPhase(state,{next:(s,phase)=>{s.phase=phase},checkVictory:()=>false});
  const options=movementOptions(ws,2);
  const accel=options.flatMap(o=>o.choices).find(c=>c.action.type==='speed'&&c.action.change===1);
  assert.ok(accel);assert.equal(accel.cost,4);
  const action=accel.action;
  const context={checkVictory:()=>false,next:()=>{},beginFighterOrders:()=>{}};
  const move=(action,advanceAfter=0)=>handleMovement(state,'p1',{type:'move',action,advanceAfter},()=>1,{ship:ws,t:ws.private_state.trial,e:effectiveCondition(ws.private_state.trial,2),lock:()=>{}},context);
  move(action,1);assert.equal(ws.speed,3);assert.equal(enemy.speed,3);assert.equal(enemy.q,ws.q);assert.equal(enemy.r,ws.r);assert.equal(state.unitLocks.v,true);
  assert.equal(ws.private_state.trial.movement.engineThrustSpent,4);assert.equal(enemy.private_state.trial.movement.engineThrustSpent,0);
  move({type:'advance',hexes:2});assert.equal(ws.q,7);assert.equal(enemy.q,7);
  assert.equal(ws.private_state.trial.movement.state.remaining,0);assert.equal(enemy.private_state.trial.movement.state.remaining,0);
  ws.private_state.trial.condition.damage.tracks.tractor.marked=4;
  refreshTractorLinks(state);assert.equal(state.tractorLinks.length,0);
  assert.equal(state.journal.at(-1).reason,'beam-destroyed');assert.equal(state.journal.at(-1).refundPower,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
