import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {initialWeaponHistory,resolveVorchanShipFire} from '../shared/weapon-resolution.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {facingDirections} from '../shared/weapon-targeting.mjs';
const hull=hullProfile('narn-gsten-v2-2e-sf'),enemy=hullProfile('narn-gquan-v3-2e-sf');
const cases=[['light-pulse-cannon',1,8],['medium-pulse-cannon',2,10],['heavy-pulse-cannon',3,15]];
function unit(h,id,owner,q,r,facing,turn){
 return {id,owner_id:owner,q,r,facing,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id),powerAllocation:{turn,deactivated:[]},ewAllocation:{turn,offensive:{},defensive:0}}}};
}
for(const [id,turns,damage] of cases){
 test(id+' preserves authoritative fixed interval, dice and replay compatibility',()=>{
  const weapon=WEAPON_CATALOG[id],mount=hull.weaponMounts.find(m=>m.weaponId===id);
  assert.ok(mount);assert.equal(weapon.armingTurns,turns);
  const source=unit(hull,'a','p1',10,10,0,turns);
  source.private_state.trial.ewAllocation.offensive.b=4;
  const shot={shipId:'a',targetId:'b',mountId:mount.id,gun:1,role:'offensive',mode:'Pulse',order:1};
  const declarations=[{playerId:'p1',fire:{shots:[shot]}}],rolls=[{attackId:'a:'+mount.id+':1',roll:1}];
  let resolved,ships,incoming;
  // Select a legal bearing using the actual verified mount arc and target geometry.
  outer:for(let q=8;q<=12;q++)for(let r=8;r<=12;r++){
   if(q===10&&r===10)continue;
   const target=unit(enemy,'b','p2',q,r,3,turns),direction=facingDirections(source,target);
   if(direction.requiresChoice)continue;
   const attempt=resolveVorchanShipFire({turn:turns,ships:[source,target],declarations,defences:[],rolls,terrainVerified:true});
   if(attempt.complete&&attempt.results[0].hit&&attempt.results[0].targetNumber<=20){ships=[source,target];incoming=direction.direction;resolved=resolveVorchanShipFire({turn:turns,ships,declarations,defences:[],rolls:[{...rolls[0],roll:attempt.results[0].targetNumber}],terrainVerified:true}).results[0];break outer;}
  }
  assert.ok(resolved,'Expected legal Pulse Cannon attack');
  assert.equal(resolved.rateOfFireTurns,turns);
  assert.equal(shot.rateOfFireTurns,undefined,'Client need not specify fixed interval');
  const dice=shipDamageDice(weapon,resolved,sides=>{assert.equal(sides,5);return 2;});
  const args={weapon,targetNumber:resolved.targetNumber,attackRoll:resolved.roll,volleyRoll:dice.volleyRoll};
  const current=buildPulseDamage({...args,rateOfFireTurns:resolved.rateOfFireTurns}),legacy=buildPulseDamage(args);
  assert.deepEqual(legacy,current);
  assert.equal(current.rateOfFireTurns,turns);
  assert.equal(current.pulseCount,2);
  assert.deepEqual(current.pulseVolleys,Array(current.pulseCount).fill(damage));
  assert.throws(()=>buildPulseDamage({...args,rateOfFireTurns:99}),/Invalid pulse rate/);
  // Replay a persisted server-owned damage journal through the real tier reducer.
  const chart=enemy.hitCharts[incoming];
  const structure=chart.find(([, ,token])=>token===(['port','starboard'].includes(incoming)?'side_structure':incoming+'_structure'));
  assert.ok(structure,'Expected printed section structure on GQuan');
  const journal=[{attackId:resolved.id,...dice,subVolleys:Array.from({length:current.pulseCount},()=>({locationRoll:structure[0]}))}];
  const replay=attack=>adjudicateVorchanShipTier({ships,attacks:[attack],rollJournal:journal,turn:turns});
  const actual=replay(resolved);
  assert.equal(actual.complete,true);assert.equal(actual.outcomes[0].damage,current.damage);
  assert.ok(actual.outcomes[0].trace.length>0);
  const saved=JSON.parse(JSON.stringify(resolved));delete saved.rateOfFireTurns;
  assert.deepEqual(replay(saved),actual);
  // Fixed interval cannot be shortened by a submitted firing option.
  const history={lastFiredTurn:turns,lastActivatedTurn:1};
  if(turns>1)assert.equal(rateReadiness({weapon,history,turn:turns+1}).ready,false);
  assert.equal(rateReadiness({weapon,history,turn:turns*2}).ready,true);
  assert.throws(()=>rateReadiness({weapon,history,turn:turns*2,order:{rateOfFireTurns:turns}}),/no variable firing interval/);
 });
}
test('variable-rate Molecular Pulsar still requires the resolved interval, with its rapid and normal modes distinct',()=>{
 const weapon=WEAPON_CATALOG['molecular-pulsar'],args={weapon,targetNumber:12,attackRoll:4,volleyRoll:2};
 assert.throws(()=>buildPulseDamage(args),/Invalid pulse rate/);
 assert.equal(buildPulseDamage({...args,rateOfFireTurns:1}).bonus,0);
 assert.ok(buildPulseDamage({...args,rateOfFireTurns:2}).bonus>0);
});
