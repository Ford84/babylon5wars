import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {currentMover} from '../shared/small-craft-state.mjs';
import {dewShipEntries,dewDefenceView,validateDewDefence,prepareDewShipTier,settleDewShipTier,chooseDewShipDamage} from '../shared/battle-dew-ship-combat.mjs';
import {mineDamage} from '../shared/specialist-warfare.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Beta',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
const config={research:true,dewActivationResearch:true,dewShipCombatResearch:true,fields:[{ownerId:'p2',budget:120,zone:[{q:11,r:1}],mines:[{id:'acar',cardId:'acar-a',q:11,r:1,targetRanges:{capital:5,medium:5}}]}]};
const make=(cfg=config)=>createBattle(rows,players,'standard',{operations:true,minefieldResearch:cfg,combatFlow:'automatic'});
const step=(s,p,c,n=1)=>executeBattle(JSON.parse(JSON.stringify(s)),p,c,typeof n==='function'?n:()=>n);
// Keep attack and location dice at 1; vary only the DEW damage die. A
// Vorchan forward retro thruster has armour 5: 1D10+4 with a roll of 1
// is fully absorbed, while a roll of 3 penetrates for exactly 2 boxes.
const penetratingDie=(sides,context)=>context?.label==='DEW Mine Damage'?3:1;
function ready(){
 let s=make();s.ships[0].speed=8;
 for(const p of ['p1','p2'])s=step(s,p,{type:'power'});
 s=step(s,'p1',{type:'initiative'},2);s=step(s,'p2',{type:'initiative'},19);
 s=step(s,'p1',{type:'ew',mineDetection:8});s=step(s,'p2',{type:'ew'});
 for(const p of ['p1','p2'])s=step(s,p,{type:'jump',open:false});
 for(let i=0;s.phase!=='fire_commit'&&s.turn===1&&i<24;i++){
  const actor=requiredActors(s)[0];let command;
  if(s.phase==='movement'){const mover=currentMover(s),remaining=mover.private_state.trial.movement.state.remaining;command=remaining?{type:'move',action:{type:'advance',hexes:remaining}}:{type:'movement-done'};}
  else if(s.phase==='combat_pivot')command={type:'combat-pivot-done'};
  else if(s.phase==='close_combat_ew')command={type:'close-combat-ew',allocation:{}};
  else if(s.phase==='fighter_orders')command={type:'fighter-orders',orders:[],flyerOrders:[]};
  else assert.fail('Unexpected phase '+s.phase);
  s=step(s,actor,command);
 }
 assert.equal(s.phase,'fire_commit');assert.equal(s.minefield.mines[0].pending.targetId,'a');return s;
}
function choices(rows){return {dewDirections:Object.fromEntries(rows.filter(a=>a.requiresAspect).map(a=>[a.id,a.aspectChoices[0]])),dewShieldChoices:Object.fromEntries(rows.filter(a=>a.shieldChoices.length).map(a=>[a.id,a.shieldChoices[0].id]))};}
const reserve={shipId:'a',mountId:'twin_nose_port',gun:1,role:'defensive',mode:'Standard'};
const damaged=s=>Object.values(s.ships[0].private_state.trial.condition.damage.tracks).some(t=>t.marked>0);
test('DEW ship research is explicit and cannot admit fighter target instructions',()=>{
 assert.throws(()=>make({...config,dewActivationResearch:false}),/requires explicit/);
 const c=structuredClone(config);c.fields[0].mines[0].targetRanges.fighter=1;assert.throws(()=>make(c),/excludes fighter/);
});
test('real DEW attack and stationary mine fire are simultaneous; destroying the mine does not cancel its committed shot',()=>{
 let s=ready();const option=battleView(s,'p1').minefield.fireOptions.find(o=>o.mountId==='plasma_forward');assert.ok(option);
 const {mountId,gun,mineId,rateOfFireTurns}=option;
 s=step(s,'p1',{type:'fire',fire:{shots:[],mineShots:[{mountId,gun,mineId,...(rateOfFireTurns!==undefined?{rateOfFireTurns}:{})}]}},penetratingDie);
 const events=[...s.journal];
 for(let i=0;s.turn===1&&i<24;i++){
  const actor=requiredActors(s)[0];
  if(s.dewPending){const p=s.dewPending;assert.equal(actor,'p1');s=step(s,actor,{type:'dew-choice',attackId:p.attackId,value:p.choices[0]},penetratingDie);}
  else if(s.phase==='fire_commit')s=step(s,actor,{type:'fire',fire:{shots:[]}},penetratingDie);
  else if(s.phase==='fire_resolution'){const incoming=battleView(s,actor).dewDefence??[];s=step(s,actor,{type:'defence',assignments:[],directions:{},...choices(incoming)},penetratingDie);}
  else break;
  events.push(...s.journal);
 }
 assert.equal(s.minefield.mines[0].destroyed,true);assert.equal(s.minefield.mines[0].lastFiredTurn,1);
 assert.ok(events.some(e=>e.type==='dew_mine_fire'&&e.hit&&e.damage===7&&e.damageDice[0]===3));assert.ok(events.some(e=>e.type==='stationary_mine_fire'&&e.hit));
 const damage=events.find(e=>e.type==='dew_mine_damage');assert.ok(damage);assert.ok(damage.trace.some(t=>t.damageIn===7&&t.armour===5&&t.marked===2));assert.ok(damaged(s));
});
test('reserved ship gun validates against incoming DEW, rejects duplicate/foreign allocation, spends readiness on actual attack',()=>{
 const s=ready();s.phase='fire_resolution';s.declarations=[{playerId:'p1',fire:{shots:[reserve]}}];
 const incoming=dewDefenceView(s,s.ships,'p1');assert.equal(incoming.length,1);assert.ok(incoming[0].allowedGuns.length);
 const a={shipId:reserve.shipId,mountId:reserve.mountId,gun:1,attackId:incoming[0].id},cmd={...choices(incoming),dewAssignments:[a]};
 assert.throws(()=>validateDewDefence(s,s.ships,'p1',cmd,[a]),/unique reserved gun/);
 assert.throws(()=>validateDewDefence(s,s.ships,'p1',{...cmd,dewAssignments:[a,a]}),/unique reserved gun/);
 assert.throws(()=>validateDewDefence(s,s.ships,'p2',cmd),/Unknown DEW|unique reserved/);
 const d=validateDewDefence(s,s.ships,'p1',cmd);s.defences=[{playerId:'p1',defence:{assignments:[]},dew:d}];
 prepareDewShipTier(s,s.ships,()=>1);
 assert.equal(s.ships[0].private_state.trial.weaponReadiness[reserve.mountId][1].lastFiredTurn,1);assert.equal(s.minefield.mines[0].lastFiredTurn,1);
 const saved=JSON.parse(JSON.stringify(s));prepareDewShipTier(saved,saved.ships,()=>{throw Error('unexpected reroll')});assert.deepEqual(saved.dewTier,s.dewTier);
});
test('a saved committed DEW hit survives simultaneous destruction and resolves only once',()=>{
 let s=ready();s.phase='fire_resolution';s.declarations=[];const incoming=dewDefenceView(s,s.ships,'p1');s.defences=[{playerId:'p1',defence:{assignments:[]},dew:validateDewDefence(s,s.ships,'p1',choices(incoming))}];
 prepareDewShipTier(s,s.ships,penetratingDie);assert.equal(s.dewTier.attacks.length,1);assert.equal(s.dewTier.attacks[0].volleys[0].damage,7);Object.assign(s.minefield.mines[0],mineDamage(s.minefield.mines[0],6));assert.equal(s.minefield.mines[0].destroyed,true);
 let complete=settleDewShipTier(s,()=>1);
 for(let n=0;!complete&&n<12;n++){const p=s.dewPending;assert.ok(p);s=JSON.parse(JSON.stringify(s));assert.throws(()=>chooseDewShipDamage(s,'p2',{type:'dew-choice',attackId:p.attackId,value:p.choices[0]}));chooseDewShipDamage(s,'p1',{type:'dew-choice',attackId:p.attackId,value:p.choices[0]});complete=settleDewShipTier(s,()=>1);}
 assert.equal(complete,true);assert.ok(damaged(s));assert.ok(s.journal.find(e=>e.type==='dew_mine_damage').trace.some(t=>t.damageIn===7&&t.armour===5&&t.marked===2));assert.equal(s.dewResolvedTurn,1);assert.equal(settleDewShipTier(s,()=>{throw Error('reroll')}),true);
});

test('a minimum DEW hit is fully absorbed by Vorchan retro thruster armour without losing the shot or rearming',()=>{
 let s=ready();s.phase='fire_resolution';s.declarations=[];const incoming=dewDefenceView(s,s.ships,'p1');s.defences=[{playerId:'p1',defence:{assignments:[]},dew:validateDewDefence(s,s.ships,'p1',choices(incoming))}];
 prepareDewShipTier(s,s.ships,()=>1);
 assert.equal(s.dewTier.attacks.length,1);assert.equal(s.dewTier.attacks[0].volleys[0].damage,5);assert.equal(s.minefield.mines[0].lastFiredTurn,1);
 let complete=settleDewShipTier(s,()=>1);
 for(let n=0;!complete&&n<12;n++){const p=s.dewPending;chooseDewShipDamage(s,'p1',{type:'dew-choice',attackId:p.attackId,value:p.choices[0]});complete=settleDewShipTier(s,()=>1);}
 assert.equal(complete,true);assert.equal(damaged(s),false);assert.ok(s.journal.find(e=>e.type==='dew_mine_damage').trace.some(t=>t.damageIn===5&&t.armour===5&&t.marked===0));assert.equal(s.dewResolvedTurn,1);
});
