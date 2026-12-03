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
test('isolated registered White Star resolves pulse, normal laser and three-turn sustained fire through guided combat and deterministic replay',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'b5-12b-'));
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
  const setEW=turn=>{t.ewAllocation={turn,offensive:turn===3||turn===5?{}:{v:4},defensive:0};enemy.private_state.trial.ewAllocation={turn,offensive:{},defensive:turn===3||turn===5?6:0};};
  const shoot=(turn,mountId,mode,extra={},roll=1)=>{
   setEW(turn);
   const shot={shipId:'ws',mountId,gun:1,role:'offensive',targetId:'v',order:1,mode,...extra};
   const fire=validateFireDeclaration({playerId:'p1',ships:[ws,enemy],turn,fire:{shots:[shot]}});
   const s={turn,phase:'fire_resolution',declarations:[{playerId:'p1',fire}],defences:[],journal:[],choices:{},approaches:{}};
   assert.equal(beginGuidedCombat(s,[ws,enemy]),true);
   let n=0;
   while(s.resolution&&n++<250){
    const r=s.resolution,stage=r.stage;
    const command={attackId:r.attack.id,stage,type:stage.endsWith('_roll')?'combat-roll':stage.endsWith('_choice')?'combat-choice':'combat-ok',...(stage.endsWith('_choice')?{value:r.candidates[0]}:{})};
    // Fix location rolls to 1 and damage/count to 1; use requested d20 for hit only.
    advanceGuidedCombat(s,r.actorId,command,sides=>stage==='attack_roll'?roll:1);
   }
   assert.equal(s.resolution,null,'guided queue did not finish');
   const a=s.attacks[0],replay=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices});
   assert.equal(replay.complete,true);assert.equal(a.blockers.length,0);
   const outcome=replay.outcomes.find(x=>x.attackId===a.id);
   t.weaponReadiness[mountId][1].lastFiredTurn=turn;
   commitAdvancedFire(t,{weapon:hull.weapons.find(w=>w.id===hull.weaponMounts.find(m=>m.id===mountId).weaponId),mountId,mode,targetId:'v',conditions:a.sustainedConditions,hit:a.hit,damage:outcome?.advancedDamage,trace:outcome?.trace});
   return {a,dice:s.dice[0],outcome};
  };
  let r=shoot(1,'pulsar_2','Pulse',{rateOfFireTurns:2});assert.equal(r.a.hit,true);assert.equal(r.dice.volleyRoll,1);assert.ok(r.outcome.trace.length>0);
  // Normal fire from the same registered laser card.
  r=shoot(1,'laser_1','Raking');assert.equal(r.a.hit,true);assert.equal(r.dice.damageDice.length,4);
  // Start an independent arming cycle, then continue at the same target
  // for three turns. The first hit is deliberately a miss; later hits
  // require no die after the first successful one.
  let a=make('fresh','p1',hull.id,4,1).private_state.trial;
  t.advancedSystems=a.advancedSystems;t.powerAllocation=null;t.weaponReadiness=a.weaponReadiness;
  for(let turn=1;turn<=5;turn++){
   const p=prepareShipPower({hull,trial:t,turn,deactivated:['jammer','pulsar_2','pulsar_3','pulsar_4','pulsar_5'],doubleArm:['laser_1']});
   Object.assign(t,{powerAllocation:p.allocation,advancedSystems:p.advancedSystems});
   if(turn>=3){
    t.advancedSystems.sustainedMovement={laser_1:{turn,targetId:'v',qualified:true}};
    const result=shoot(turn,'laser_1','Sustained',{},turn===3?20:1);
    if(turn===3)assert.equal(result.a.hit,false);
    else if(turn===4){assert.equal(result.a.hit,true);assert.equal(result.a.automaticHit,false);}
    else {assert.equal(result.a.hit,true);assert.equal(result.a.automaticHit,true);assert.equal(result.dice.roll,null);}
   }
   t.advancedSystems=finishAdvancedPowerTurn(t,turn).advancedSystems;
  }
  const cooldown=prepareShipPower({hull,trial:t,turn:6,deactivated:['jammer']});
  assert.ok(cooldown.allocation.deactivated.includes('laser_1'));assert.equal(cooldown.advancedSystems.sustained.laser_1.active,null);
 }finally{await rm(dir,{recursive:true,force:true});}
});
