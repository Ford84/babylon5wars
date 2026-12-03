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
test('registered White Star pulse allocation survives a destroyed anchor and replays every pulse',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5-12ab-'));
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
  const t=ws.private_state.trial;
  // Start a fully powered test at turn one with the deficit covered by
  // nonweapon systems (only source-reviewed fixed power is released).
  const power=prepareShipPower({hull,trial:{...t,powerAllocation:null},turn:1,deactivated:['jammer']});
  Object.assign(t,{powerAllocation:power.allocation,advancedSystems:power.advancedSystems});

  const {newSentriFlight}=await load('centauri-combat-data');
  const {carrierFlyers}=await load('flyer-shuttle');
  const {shuttleCombatUnit}=await load('vorchan-operations');
  const flight={...newSentriFlight(),id:'flight',label:'Sentri',kind:'fighter-flight',owner_id:'p2',status:'deployed',q:7,r:4,facing:4,speed:0,jinking:0};
  const f=carrierFlyers(enemy,hull,1)[0];
  const flyer=shuttleCombatUnit({...f,id:'flyer',owner_id:'p2',status:'deployed',q:7,r:4,facing:4,speed:0,damage:8});
  const excluded={...flyer,id:'excluded',damage:0};
  t.ewAllocation={turn:1,offensive:{flight:4,[enemy.id+'-shuttle-flight']:4},defensive:0};
  const units=[ws,enemy,flight,flyer,excluded],base={shipId:'ws',mountId:'pulsar_2',gun:1,role:'offensive',mode:'Pulse',rateOfFireTurns:2,order:1};
  const single=validateFireDeclaration({playerId:'p1',ships:units,turn:1,fire:{shots:[{...base,targetId:'flight'}]}});
  assert.equal(single.shots.length,1);
  const stack={...base,targetId:'flyer',targetIds:['flyer','flight']};
  const selectedStack=validateFireDeclaration({playerId:'p1',ships:units,turn:1,fire:{shots:[stack]}});assert.deepEqual(selectedStack.shots[0].targetIds,['flyer','flight']);
  function exercise(fire,mixed){
   const s={turn:1,phase:'fire_resolution',declarations:[{playerId:'p1',fire}],defences:[],journal:[],choices:{},approaches:{}};
   assert.equal(beginGuidedCombat(s,units),true);
   let n=0,allocationCount=0,finalStates=null;
   while(s.resolution&&n++<100){
    const r=s.resolution,stage=r.stage;
    let value=r.candidates[0];
    if(stage==='pulse_choice'){
     assert.equal(r.actorId,'p2');
     const ids=r.pulsePending.choices;
     assert.ok(ids.every(x=>x.targetId!=='excluded'));
     if(mixed&&allocationCount===0)value=JSON.stringify(['flyer']);
     else{assert.ok(ids.every(x=>x.targetId==='flight'));value=ids.find(x=>x.targetId==='flight').key;}
     assert.throws(()=>advanceGuidedCombat(structuredClone(s),'p1',{type:'combat-choice',attackId:r.attack.id,stage,value},()=>1),/prompt/);
     allocationCount++;
    }
    const command={attackId:r.attack.id,stage,type:stage.endsWith('_roll')?'combat-roll':stage.endsWith('_choice')?'combat-choice':'combat-ok',...(stage.endsWith('_choice')?{value}:{})};
    const before=r;
    advanceGuidedCombat(s,r.actorId,command,sides=>stage==='damage_roll'?3:1);
    if(!s.resolution)finalStates=before.states;
   }
   assert.equal(s.resolution,null);
   assert.ok(allocationCount>=3);assert.equal(s.dice[0].volleyRoll,3);assert.equal(s.dice[0].pulseAssignments.length,allocationCount);
   const a=s.attacks[0];assert.equal(a.hit,true);assert.equal(a.blockers.length,0);
   const replay=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices});
   assert.equal(replay.complete,true);assert.deepEqual(replay.states,finalStates);assert.equal(replay.states.excluded.shuttleDamage,0);
   if(mixed)assert.equal(replay.states.flyer.shipDestroyed,true);
   else assert.equal(replay.states.flyer.shuttleDamage,8);
   assert.ok(replay.states.flight.fighters.some(x=>x.damage>0));
   const journal=structuredClone(s.dice);journal[0].pulseAssignments.pop();
   const incomplete=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:journal,defenderChoices:s.choices});
   assert.equal(incomplete.complete,false);assert.equal(incomplete.pending[0].type,'pulse');
  }
  exercise(single,false);
  exercise(selectedStack,true);
  const {fighterDefensiveReserve,resolveFighterDefensiveFire}=await load('fighter-defensive-fire');
  const {buildPulseDamage}=await load('advanced-fire-resolution');
  const declarations=[{playerId:'p1',fire:selectedStack}],id='ws:pulsar_2:1',rolls=[{attackId:id,roll:1}];
  const args={turn:1,ships:units,declarations,defences:[],rolls,terrainVerified:true};
  const before=resolveVorchanShipFire(args).results[0];
  const groups=fighterDefensiveReserve(flight,1).groups.slice(0,2),defence=resolveFighterDefensiveFire({flight,turn:1,assignments:groups.map(g=>({groupId:g.id,attackId:id})),attacks:[{id,source:ws,target:flyer,targets:[flyer,flight],interceptable:true}]});
  const after=resolveVorchanShipFire({...args,fighterModifiers:defence.modifiers}).results[0];
  assert.equal(after.blockers.length,0);assert.equal(after.targetNumber,before.targetNumber+defence.modifiers[id].total);
  assert.equal(after.intercept.total,defence.modifiers[id].total);
  const weapon=hull.weapons.find(w=>w.id==='molecular-pulsar');
  const count=a=>buildPulseDamage({weapon,rateOfFireTurns:2,targetNumber:a.targetNumber,attackRoll:a.roll,volleyRoll:1});
  assert.ok(after.hit);assert.ok(count(after).pulseCount<count(before).pulseCount);
  const miss=resolveVorchanShipFire({...args,rolls:[{attackId:id,roll:Math.min(20,before.targetNumber)}],fighterModifiers:defence.modifiers}).results[0];
  assert.equal(miss.hit,false);
 }finally{await rm(dir,{recursive:true,force:true});}
});
