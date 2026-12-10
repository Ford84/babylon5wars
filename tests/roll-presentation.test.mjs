import test from 'node:test';
import assert from 'node:assert/strict';
import {attackCalculation,damageCalculation,damageRuleNotes,traceCalculation,damagePreviewLines} from '../shared/roll-presentation.mjs';
import {vorchanTargetingPreview} from '../shared/weapon-targeting.mjs';
import {applyVorchanStandardVolley,initialVorchanDamage,vorchanDamageProfile,rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
const shooter={id:'a',q:0,r:0,facing:1,libraryId:LIB.id,hullClass:LIB.class};
const target={...shooter,id:'b',q:3,facing:4};
test('running hit calculation includes range, EW, fire control, condition and interception',()=>{
 const p=vorchanTargetingPreview({shooter,target,mountId:'plasma_forward',attackerOffensiveEW:8,targetDefensiveEW:3,otherModifiers:[{value:-1,reason:'Condition',verified:true}]});
 const steps=attackCalculation({breakdown:p.breakdown,intercept:{total:-2}});
 assert.deepEqual(steps,['Defence (12)','−1 Per Hex × 3 (9)','OEW +8 (17)','DEW −3 (14)','Fire Control +3 (17)','Condition / Other −1 (16)','Interception −2 (14)']);
 assert.equal(p.hitOnD20AtOrBelow-2,14);
 const noLock=vorchanTargetingPreview({shooter,target,mountId:'plasma_forward'});
 assert.equal(attackCalculation({breakdown:noLock.breakdown})[1],'−2 Per Hex × 3 · No Lock-On (6)');
 assert.equal(attackCalculation({breakdown:noLock.breakdown}).at(-1),`Fire Control +3 (${noLock.hitOnD20AtOrBelow})`);
});
test('damage formula exposes fixed bonus and range loss for every plasma strength',()=>{
 for(const [chargeTurns,count,bonus] of [[1,1,4],[2,2,8],[3,4,12]]){
  const r=rollVorchanDamage({mountId:'plasma_forward',chargeTurns,dice:Array(count).fill(8),range:3});
  const d=damageCalculation(r);assert.equal(d.formula,`${count}d10 + ${bonus} − 3 Range`);assert.ok(d.arithmetic.endsWith(`= ${r.damage}`));assert.equal(r.damage,count*8+bonus-3);
 }
 const twin=rollVorchanDamage({mountId:'twin_nose_port',dice:[7],range:3});
 assert.equal(damageCalculation(twin).formula,'1d10 + 4');assert.equal(damageCalculation(twin).arithmetic,'7 + 4 = 11');
});
test('critical damage presentation uses adjusted dice with minimum one and retains the fixed bonus',()=>{
 const r=rollVorchanDamage({mountId:'plasma_forward',chargeTurns:2,dice:[1,8],damageLoss:2,range:30});
 const d=damageCalculation(r);assert.equal(r.raw,15);assert.equal(r.damage,0);assert.equal(d.arithmetic,'1 + 6 + 8 − 30 = 0 (Minimum 0)');assert.match(d.penalty,/Minimum 1/);
 // Existing saved volleys lacking metadata remain readable without inventing modifiers.
 assert.equal(damageCalculation({dice:[7],damage:11}).arithmetic,'7 · Total 11');
});

import {VARLA_PRIDO} from '../shared/churio-ships.mjs';
import {applyShuttleVolleys} from '../shared/flyer-shuttle.mjs';
test('every applicable hit term reaches the saved server threshold',()=>{
 const attack={mode:'Piercing',targetNumber:9,breakdown:{baseDefence:16,distance:3,rangePerHex:-1,rangePenalty:-3,offensiveEW:4,defensiveEW:-1,fireControl:3,elintOffensive:2,elintDefensive:1,fighterJinking:-2,stealthModifier:-1,havocBonus:1,shieldModifier:-2,modeModifier:-4,extra:-1,jammer:'partial'},intercept:{total:-2}};
 const steps=attackCalculation(attack);
 for(const label of ['Target Jinking','Stealth','Boarding Lock-On','Jammer','Piercing','Interception'])assert.ok(steps.some(x=>x.includes(label)),label);
 assert.equal(steps.at(-1),'Interception −2 (9)');
});
test('elite adjusted dice are displayed exactly as used by the damage resolver',()=>{
 const args={libraryId:VARLA_PRIDO.id,mountId:'heavy_15',range:3,damageLoss:2};
 const profile=vorchanDamageProfile(args),result=rollVorchanDamage({...args,dice:[1,10]});
 assert.deepEqual(result.effectiveDice,[2,9]);
 assert.equal(result.damage,17);
 const shown=damageCalculation(result);
 assert.equal(shown.arithmetic,'2 + 9 + 6 = 17');
 assert.match(shown.penalty,/Elite Crew/);
 assert.match(shown.penalty,/Rolled: 1, 10/);
 assert.ok(damagePreviewLines(profile).some(x=>x.includes('Crew Bonus: +1')));
 assert.deepEqual(profile.formula,result.formula);
});
test('plasma armour and overkill explain both tracks, including prior erosion',()=>{
 const state=initialVorchanDamage();
 state.armourLoss={twin_nose_port:1};
 const r=applyVorchanStandardVolley({state,damage:15,plasma:true,incoming:'forward',locationRoll:6,systemChoice:'twin_nose_port'});
 assert.equal(r.trace[0].currentArmour,2);
 assert.equal(r.trace[0].effectiveArmour,1);
 assert.match(traceCalculation(r.trace[0]).join(' '),/Current 2 → 1/);
 assert.match(traceCalculation(r.trace[0]).join(' '),/8 Damage Passed On/);
 assert.ok(damageRuleNotes({plasma:true,plasmaStream:true}).some(x=>x.includes('Permanently')));
 assert.ok(damageRuleNotes({matter:true}).some(x=>x.includes('Ignores Armour')));
 const s=applyShuttleVolleys({stats:{boxes:10,armour:3}},{shuttleDamage:0,shipDestroyed:false},{damage:5,plasma:true});
 assert.equal(s.trace[0].effectiveArmour,1);
 assert.equal(s.trace[0].marked,4);
 assert.match(traceCalculation(s.trace[0]).join(' '),/Current 3 → 1/);
 assert.deepEqual(traceCalculation({armour:3,marked:2}),['Armour 3','2 Boxes Marked']);
});

import {fighterAttackCalculation,interceptionDetails,initiativeCalculation,criticalCalculation,dropoutExplanation,fighterDamageArithmetic} from '../shared/roll-presentation.mjs';
import {initiativeBonusBreakdown,criticalBonusBreakdown} from '../shared/ship-enhancement-rules.mjs';
import {unitInitiative} from '../shared/initiative-sequence.mjs';
import {newSentriFlight,resolveFlightAttack} from '../shared/centauri-combat-data.mjs';
import {FLIGHT_MARGIN_TABLE} from '../shared/rule-tables.mjs';
test('fighter and individual flyer modifier explanations agree with the authoritative threshold',()=>{
 const p={baseDefence:7,baseRangePenalty:-4,rangePenalty:-6,ew:{offensive:7,combatPivot:-1,ownJinking:-2,targetJinking:0},fireControl:1,stealthModifier:-1,havocBonus:1,shieldModifier:-1};
 assert.equal(fighterAttackCalculation(p,{total:-2}).at(-1),'Interception −2 (3)');
 const flyer={baseDefence:8,offensiveBonus:3,rangePenalty:-2,defensivePenalty:-2,pivotPenalty:-1,shieldModifier:-1,otherModifier:1};
 assert.equal(fighterAttackCalculation(flyer,{total:-1}).at(-1),'Interception −1 (5)');
});
test('flight margin table mirrors all seven existing resolution bands',()=>{
 const f=newSentriFlight(6);
 for(let margin=-12;margin<=12;margin++){
  const r=resolveFlightAttack(f,10+margin,10),index=FLIGHT_MARGIN_TABLE.findIndex(([lo,hi])=>(lo===null||margin>=lo)&&(hi===null||margin<=hi));
  assert.equal(r.hits,index);
 }
});
test('initiative and critical explanations separate elite crew and active security officer effects',()=>{
 const b=initiativeBonusBreakdown(VARLA_PRIDO,{});
 assert.deepEqual(b,{base:2,crew:1,officers:1});
 const result={...unitInitiative({roll:10,printedBonus:4,speed:3,launchedOrLanded:true,otherModifiers:-2}),bonusBreakdown:b};
 assert.equal(result.total,4);
 assert.deepEqual(initiativeCalculation(result),['Base Initiative +2','Crew +1','Officers +1','Low Speed −4','Hangar Operations −4','Condition / Other −2']);
 const c=criticalBonusBreakdown(VARLA_PRIDO,{},'command');
 assert.deepEqual(criticalCalculation({marked:5,excess:0,...c}),['Damage +5','Crew −1','Officer −2']);
});
test('interception explains ADT, flight reduction and cumulative stacking separately',()=>{
 const rows=interceptionDetails({total:-2,contributions:[{gunId:'a:guardian:1',printedBase:-3,base:-4,advancedTargeting:true,flightReduction:1,stackingPenalty:1,modifier:-2}]});
 assert.match(rows[0].description,/Printed −3 · ADT −1 · Effective Rating −4 · Flight Penalty \+1 · Stacking \+1 · Applied −2/);
 assert.deepEqual(dropoutExplanation(3,2).lines,['Remaining Structure: 3','Repair Penalty: +2','Remain In Combat On Modified D10 ≤ 3']);
 assert.equal(fighterDamageArithmetic({formula:'2d6+2',count:2,sides:6,values:[3,5]}),'3 + 5 + 2 = 10 Before Armour');
});

import {weaponChargeOverview,rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {elintExplanation} from '../shared/roll-presentation.mjs';
test('charge overview matches existing arming rules for every plasma charge level',()=>{
 const w=weaponRecord('plasma-accelerator');
 for(let turn=1;turn<=8;turn++)for(const history of [{lastFiredTurn:0,lastActivatedTurn:1},{lastFiredTurn:3,lastActivatedTurn:1},{lastFiredTurn:3,lastActivatedTurn:5}]){
  const c=weaponChargeOverview(w,history,turn);
  for(const o of c.rows){assert.equal(o.ready,rateReadiness({weapon:w,history,turn,order:{rateOfFireTurns:o.turns}}).ready);assert.equal(rateReadiness({weapon:w,history,turn:o.earliest,order:{rateOfFireTurns:o.turns}}).ready,true);}
 }
 const c=weaponChargeOverview(w,{lastFiredTurn:3,lastActivatedTurn:1},4);
 assert.deepEqual(c.rows.map(x=>[x.turns,x.damage,x.charged,x.earliest]).sort((a,b)=>a[0]-b[0]),[[1,'1D10 + 4 − 1 Per Hex',1,4],[2,'2D10 + 8 − 1 Per Hex',1,5],[3,'4D10 + 12 − 1 Per Hex',1,6]]);
 assert.ok(weaponChargeOverview(w,{lastFiredTurn:3,lastActivatedTurn:1},4,{powered:false}).rows.every(o=>!o.ready&&o.earliest===null));
 assert.equal(weaponChargeOverview(w,null,4).known,false);
});
test('ELINT breakdown retains contributing scouts and the capped final value',()=>{
 const lines=elintExplanation({ownOffensive:4,closeCombat:1,disrupted:2,disruptorIds:['disruptor'],offensive:3,offensiveScoutId:'scout',defensive:2,loanedDefence:3,blanket:1,defensiveSources:[{scoutId:'loan',bonus:3}]},id=>id.toUpperCase());
 assert.ok(lines.includes('Effective Own OEW: 4 (Includes 1 Close Combat EW)'));
 assert.ok(lines.includes('OEW Disrupted: −2 · DISRUPTOR'));
 assert.ok(lines.includes('Best Offensive Scout: SCOUT · +3 OEW'));
 assert.ok(lines.includes('Defensive Loan: LOAN · +3 DEW'));
 assert.ok(lines.includes('Effective ELINT DEW: 2 (Capped By Target Defence)'));
});

test('dropout explanation separates repair penalty and intrinsic fighter modifier, retaining the authoritative total',()=>{
 assert.deepEqual(dropoutExplanation(3,0,-4),{kind:'dropout',remaining:3,penalty:-4,lines:['Remaining Structure: 3','Drop-Out Modifier: −4','Remain In Combat On Modified D10 ≤ 3']});
 assert.deepEqual(dropoutExplanation(3,2,-4),{kind:'dropout',remaining:3,penalty:-2,lines:['Remaining Structure: 3','Repair Penalty: +2','Drop-Out Modifier: −4','Remain In Combat On Modified D10 ≤ 3']});
 assert.equal(dropoutExplanation(3,4,-4).penalty,0);
});
