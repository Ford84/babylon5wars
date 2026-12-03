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
test('isolated White Star defence snapshot, criticals, adaptive allocation and containment explosion',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5-12c-'));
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
  const ws=make('ws','p1',hull.id,4,1),enemy=make('v','p2',LIB.id,7,4);

  const {defenceState,applyExposure,commitAdaptiveDecision}=await load('advanced-defences');
  const {criticalChecksForShip,resolveShipCritical,effectiveCondition}=await load('ship-condition');
  const {handlePower}=await load('battle-command-power');
  const t=ws.private_state.trial,et=enemy.private_state.trial;
  const power=prepareShipPower({hull,trial:{...t,powerAllocation:null},turn:1,deactivated:['laser_1']});
  Object.assign(t,{powerAllocation:power.allocation,advancedSystems:power.advancedSystems});
  et.ewAllocation={turn:1,offensive:{ws:2},defensive:0};
  const shots=[1,2].map(gun=>({shipId:'v',mountId:'twin_nose_port',gun,role:'offensive',targetId:'ws',mode:'Standard',order:gun}));
  const declarations=[{playerId:'p2',fire:validateFireDeclaration({playerId:'p2',ships:[enemy,ws],turn:1,fire:{shots}})}];
  const ids=shots.map(x=>['v',x.mountId,x.gun].join(':'));
  const args={turn:1,ships:[enemy,ws],declarations,defences:[{playerId:'p1',shieldChoices:Object.fromEntries(ids.map(id=>[id,'shield_port'])),defence:{assignments:[]}}],rolls:ids.map(attackId=>({attackId,roll:1})),terrainVerified:true};
  t.condition.damage.tracks.shield_port.marked=5;
  const fire=resolveVorchanShipFire(args);assert.equal(fire.complete,true,JSON.stringify(fire.results));assert.ok(fire.results.every(x=>x.hit));
  assert.ok(fire.results.every(x=>x.breakdown.shield.id==='shield_port'&&x.breakdown.shield.strength===2&&x.breakdown.jammer==='full'));
  const frozen=structuredClone(args.ships);
  const replay=adjudicateVorchanShipTier({ships:frozen,attacks:fire.results,rollJournal:ids.map((attackId,i)=>({attackId,damageDice:[10],locationRoll:i===0?10:12})),defenderChoices:{[ids[0]]:{systemChoice:'shield_port'}}});
  assert.equal(replay.complete,true,JSON.stringify(replay.pending));
  assert.equal(replay.states.ws.tracks.shield_port.marked,6);
  assert.equal(replay.exposures.length,2);
  assert.ok(replay.outcomes.every(x=>x.damage===12));
  assert.equal(t.condition.damage.tracks.shield_port.marked,5);
  for(const event of replay.exposures)applyExposure(t,{...event,turn:1});
  commitAdaptiveDecision(t,2,{particle:1});
  assert.equal(t.advancedSystems.adaptiveArmour.allocated.particle,1);
  t.condition.damage=replay.states.ws;
  assert.equal(defenceState(ws,1).shields.find(x=>x.id==='shield_port').strength,0);
  t.condition.damage.tracks.shield_starboard.marked=5;
  t.condition.damage.tracks.jammer.marked=3;
  t.condition.damage.criticalCandidates=['shield_starboard','jammer','tractor'];
  const checks=criticalChecksForShip(t,1);assert.ok(!checks.some(x=>x.systemId==='tractor'));
  let crit=resolveShipCritical(t,1,checks.find(x=>x.systemId==='shield_starboard'),20);
  assert.equal(crit.result.total,25);assert.equal(crit.trial.advancedSystems.shields.shield_starboard.criticalLoss,1);assert.equal(crit.trial.advancedSystems.shields.shield_starboard.absorptionDisabled,true);
  crit=resolveShipCritical(crit.trial,1,checks.find(x=>x.systemId==='jammer'),20);
  assert.equal(crit.trial.advancedSystems.jammers.jammer.critical,'burnout');
  const damaged=crit.trial;damaged.condition.effects.containmentBreach=true;damaged.condition.damage.tracks.reactor.marked=7;
  ws.private_state.trial=damaged;
  const state={turn:2,phase:'power',ships:[ws,enemy],journal:[],locks:{},operations:false};
  const e=effectiveCondition(damaged,2);
  handlePower(state,'p1',{type:'power',deactivated:['jammer']},()=>1,{ship:ws,t:damaged,e,lock:()=>{}},{checkVictory:()=>true,next:()=>{}});
  assert.equal(ws.private_state.trial.condition.damage.tracks.reactor.marked,20);assert.equal(effectiveCondition(ws.private_state.trial,2).shipDestroyed,true);
 }finally{await rm(dir,{recursive:true,force:true});}
});
