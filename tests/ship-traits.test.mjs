import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SHIP_TRAITS,shipTraitIssues} from '../shared/ship-traits.mjs';
import {vulnerabilityCriticalModifier} from '../shared/critical-modifiers.mjs';
import {criticalBonusBreakdown,enhancementCriticalModifier} from '../shared/ship-enhancement-rules.mjs';
import {initialiseAblatedArmour} from '../shared/ablated-armour.mjs';
import {rollSluggishInitiative,unitInitiative} from '../shared/initiative-sequence.mjs';
import {criticalCalculation,initiativeCalculation} from '../shared/roll-presentation.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,resolveShipCritical,criticalChecksForShip} from '../shared/ship-condition.mjs';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeSmallCraft} from '../shared/vorchan-operations.mjs';
import {applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
const original=JSON.parse(readFileSync(new URL('../ship-imports/altaron/ship.json',import.meta.url),'utf8'));
const kendari='centauri-kendari-upgraded-v2-2e-sf2',vorchan='centauri-vorchan-v3-2e-sf';
const clone=x=>JSON.parse(JSON.stringify(x));
test('trait identifiers are reusable, validated and never auto-activate a ship',()=>{
 assert.deepEqual(shipTraitIssues({traits:SHIP_TRAITS}),[]);
 assert.equal(shipTraitIssues({traits:['sluggish','sluggish']}).length,1);
 assert.equal(validateShipSchema({...original,traits:['unreliable-unknown']}).valid,false);
 const data={...original,id:'centauri-trait-fixture-v2',traits:[...SHIP_TRAITS]};
 assert.equal(validateShipSchema(data).valid,true);
 assert.equal(prepareShip(data,[]).selectable,false);
 assert.throws(()=>prepareShip({...data,traits:['sluggish','sluggish']},[]),/Duplicate ship trait/);
 assert.deepEqual(shipCapabilityReport(data,{existing:HULL_PROFILES}).activation.blockers,[]);
 assert.ok(shipCapabilityReport({...data,traits:['sluggish','sluggish']},{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='traits.1'));
});
test('vulnerability stacks with existing crew and officer modifiers, without changing normal ships',()=>{
 const h={crewQuality:'elite',traits:['vulnerable-to-criticals']};
 assert.equal(vulnerabilityCriticalModifier(h),1);assert.equal(vulnerabilityCriticalModifier({}),0);
 assert.equal(enhancementCriticalModifier(h,{},'engine'),0);
 assert.equal(criticalBonusBreakdown(h,{},'engine').vulnerability,1);
 assert.match(criticalCalculation({marked:2,vulnerability:1}).join(' '),/Vulnerable To Criticals/);
});
test('sluggish is a fresh two-die penalty, permits negative total and leaves normal records unchanged',()=>{
 const h={traits:['sluggish']};let calls=0;
 const dice=rollSluggishInitiative(h,(n,ctx)=>{assert.equal(n,6);assert.equal(ctx.label,'Sluggish Initiative');calls++;return 6;});
 const result=unitInitiative({roll:1,printedBonus:0,speed:0,sluggishDice:dice});
 assert.equal(result.total,-21);assert.equal(result.modifiers.sluggish,-12);
 assert.deepEqual(result.sluggishDice,[6,6]);assert.match(initiativeCalculation(result).join(' '),/Sluggish/);assert.equal(calls,2);
 assert.equal(rollSluggishInitiative({},()=>{throw Error('unexpected die')}),null);
 assert.equal(Object.hasOwn(unitInitiative({roll:10,printedBonus:0,speed:5}).modifiers,'sluggish'),false);
 assert.throws(()=>unitInitiative({roll:1,printedBonus:0,speed:0,sluggishDice:[0,7]}));
});
test('ablation checks every system once including structure and zero armour, preserves prior loss and never adds damage',()=>{
 const h={traits:['ablated-armour'],scs:{systems:[{id:'structure',kind:'structure',armour:4,verified:true},{id:'command',kind:'command',armour:2,verified:true},{id:'engine',kind:'engine',armour:0,verified:true},{id:'reactor',kind:'reactor',armour:3,verified:true}]}};
 const damage={tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:0}])),criticalCandidates:[],armourLoss:{structure:1}};
 let i=0;const result=initialiseAblatedArmour(h,damage,()=>[1,2,1,1][i++]);
 assert.equal(i,4);assert.deepEqual(result.damage.armourLoss,{structure:2,reactor:1});
 assert.deepEqual(result.damage.tracks,damage.tracks);assert.deepEqual(result.damage.criticalCandidates,[]);
 assert.equal(result.rolls[2].reduction,0);assert.deepEqual(damage.armourLoss,{structure:1});
 const loaded=clone(result.damage);assert.equal(initialiseAblatedArmour(h,loaded,()=>{throw Error('reroll')}).damage,loaded);
 assert.equal(initialiseAblatedArmour({},damage,()=>{throw Error('unexpected die')}).damage,damage);
});
test('real staged hull exercises all three traits through battle setup, criticals, saved initiative and two full turns',()=>{
 // Node test files are isolated. Temporarily declare traits on the staged
 // profile, restore afterwards; no production record or activation is changed.
 const h=hullProfile(kendari),old=h.traits;assert.equal(h.selectable,false);h.traits=[...SHIP_TRAITS];
 try{
  const players=[{user_id:'p1'},{user_id:'p2'}];
  const row=(id,owner,lib,q,r,facing)=>({id,owner_id:owner,label:hullProfile(lib).name,q,r,facing,speed:0,private_state:{trial:{libraryId:lib,shipDataRevision:hullProfile(lib).dataRevision,fighterFlights:{}}}});
  const rows=[row('a','p1',kendari,5,10,1),row('b','p2',vorchan,8,10,4)];
  let initialCalls=0;
  const base=createBattle(rows,players,'standard',{operations:true,interactiveDice:true,initialDie:n=>{assert.equal(n,6);initialCalls++;return 1;}});
  assert.equal(initialCalls,h.scs.systems.length);
  assert.equal(base.journal.filter(e=>e.type==='ablated_armour_initialised').length,1);
  const a=base.ships[0].private_state.trial,d=a.condition.damage;
  assert.equal(d.ablatedArmourRolls.length,h.scs.systems.length);
  for(const sys of h.scs.systems){assert.equal(d.armourLoss?.[sys.id]??0,sys.armour>0?1:0);assert.equal(d.tracks[sys.id].marked,0);}
  assert.deepEqual(battleView(base,'p2').ships[0].public_state.damage.armourLoss,d.armourLoss);
  const critical=clone(a);critical.condition.damage.tracks.sensors.marked=2;critical.condition.damage.criticalCandidates=['sensors'];
  const check=criticalChecksForShip(critical,1)[0],result=resolveShipCritical(critical,1,check,12);
  assert.equal(result.result.total,15);assert.equal(result.result.modifierBreakdown.vulnerability,1);assert.equal(result.trial.condition.effects.sensorLoss,1);
  const hit=applyVorchanStandardVolley({state:d,damage:h.scs.systems.find(s=>s.id==='sensors').armour,incoming:'forward',forcedChart:'primary',locationRoll:11,primaryRoll:11,systemChoice:'sensors'});
  assert.equal(hit.state.tracks.sensors.marked,1);
  function defaultCommand(s,actor){
   let action;const view=battleView(s,actor);
   runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>action?[]:requiredActors(x),attackShips:x=>[...x.ships,...activeSmallCraft(x)],ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,c)=>{action=c;return {...x,journal:[]};}});
   assert.ok(action,s.phase);return action;
  }
  // Interactive owner-only 2D6 request follows the existing explicit d20.
  let s=clone(base),randomCalls=0,random=n=>{randomCalls++;return n===6?6:10;};
  while(s.phase==='power'){const who=requiredActors(s)[0];s=executeBattle(s,who,defaultCommand(s,who),random);}
  assert.equal(s.phase,'initiative');s=executeBattle(s,'p1',{type:'initiative',unitId:'a'},random);
  assert.equal(s.diceRequest.label,'Sluggish Initiative');assert.equal(s.diceRequest.sides,6);assert.equal(s.diceRequest.count,2);assert.equal(s.diceRequest.actorId,'p1');
  assert.throws(()=>executeBattle(s,'p2',{type:'dice-roll',requestId:s.diceRequest.id},random));
  s=clone(s);s=executeBattle(s,'p1',{type:'dice-roll',requestId:s.diceRequest.id,values:[1,1]},random);assert.deepEqual(s.diceRequest.values,[6,6]);
  const calls=randomCalls;s=clone(s);s=executeBattle(s,'p1',{type:'dice-ok',requestId:s.diceRequest.id},random);assert.equal(randomCalls,calls);
  assert.deepEqual(s.ships[0].private_state.trial.initiative.sluggishDice,[6,6]);assert.equal(s.ships[0].private_state.trial.initiative.modifiers.sluggish,-12);
  // Continue with noninteractive server dice for all ordinary legal commands.
  s.interactiveDice=false;let guard=0;
  while(s.turn<3&&s.status==='active'&&guard++<300){const who=requiredActors(s)[0];s=executeBattle(clone(s),who,defaultCommand(s,who),(n,ctx)=>n===6?2:ctx?.actorId==='p2'?12:8);
   if(s.ships[0].private_state.trial.initiative?.turn===2)assert.deepEqual(s.ships[0].private_state.trial.initiative.sluggishDice,[2,2]);
  }
  assert.equal(s.turn,3);assert.equal(initialCalls,h.scs.systems.length);
  assert.deepEqual(s.ships[0].private_state.trial.condition.damage.ablatedArmourRolls,d.ablatedArmourRolls);
  assert.deepEqual(s.ships[0].private_state.trial.condition.damage.armourLoss,d.armourLoss);
 }finally{if(old===undefined)delete h.traits;else h.traits=old;}
});
