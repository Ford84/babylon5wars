import test from 'node:test';
import assert from 'node:assert/strict';
import {boardingModifier,deliveryOutcome,missionOutcome,podAttachment,captureDefenders,captureRound,crashLandingModifier,crashLandingResult,crashLandingGeometry,extraMarineLimit,podLimit} from '../shared/boarding-rules.mjs';
test('delivery modifiers and thresholds',()=>{assert.equal(boardingModifier({delivery:true,attackerSoldiers:2,defenderSoldiers:1,destroyedSection:true}),-3);assert.equal(deliveryOutcome(5).outcome,'entered');assert.equal(deliveryOutcome(8).outcome,'repelled');assert.equal(deliveryOutcome(7,0,2).outcome,'killed');});
test('sabotage table includes casualty accumulation, damage and natural ten capture',()=>{assert.equal(missionOutcome('sabotage',1).damageDice,3);assert.equal(missionOutcome('sabotage',3).damageBonus,2);assert.equal(missionOutcome('sabotage',5).outcome,'killed');assert.equal(missionOutcome('sabotage',8).casualtyPenalty,1);assert.equal(missionOutcome('sabotage',10).outcome,'captured');assert.equal(missionOutcome('sabotage',3,0,-2).damageDice,3);});
test('other mission tables and simultaneous capture casualties',()=>{assert.equal(missionOutcome('havoc',3).temporary,'sensors');assert.equal(missionOutcome('rescue',4).outcome,'success-killed');assert.equal(missionOutcome('satellite',4).outcome,'temporary-deactivation-killed');assert.equal(captureDefenders(260),13);assert.deepEqual(captureRound({attackers:2,defenders:2,attackRolls:[5,6],defenceRolls:[2,10]}),{attackers:1,defenders:1});});
test('pod attachment speed and launch restriction',()=>{const pod={status:'deployed',q:1,r:1,speed:8,thrust:6,launchedTurn:1},target={q:1,r:1,speed:14,class:'capital'};assert.equal(podAttachment({pod,target,turn:2,section:'aft'}).eligible,false);assert.equal(podAttachment({pod,target,turn:3,section:'aft'}).needsRoll,true);assert.equal(podAttachment({pod,target,turn:3,section:'aft',roll:5}).attached,false);assert.equal(podAttachment({pod,target,turn:3,section:'aft',roll:6}).attached,true);assert.equal(podAttachment({pod,target,turn:3,section:'aft',attachedCount:2,roll:10}).eligible,false);});
test('crash landing modifiers, facing, and ramming table',()=>{const target={class:'capital',speed:0,q:4,r:4,facing:0};assert.equal(crashLandingModifier(target),7);assert.equal(crashLandingGeometry({status:'deployed',q:4,r:4,speed:1,facing:3},target,{hangarFacing:0}),true);assert.equal(crashLandingGeometry({status:'deployed',q:4,r:4,speed:0,facing:3},target),false);assert.equal(crashLandingResult({boxes:9,armour:1,damage:0},target,5).success,false);assert.equal(crashLandingResult({boxes:9,armour:1,damage:0},target,6,20).hangarDamage,10);assert.equal(crashLandingResult({boxes:9,armour:1,damage:2},target,6,1).hangarDamage,2);});
test('assault designation, not inherent Marines, doubles the class pod limit',()=>{const hull={class:'capital',combatPoints:975,marineComplement:4};assert.equal(extraMarineLimit(hull),10);assert.equal(podLimit(hull),2);assert.equal(podLimit({...hull,assaultShip:true}),4);assert.equal(podLimit({...hull,marineComplement:0,assaultShip:true}),4);});
test('class limits include HCV aliases and ordinary bases with inherent Marines',()=>{for(const [shipClass,limit] of Object.entries({medium:1,hcv:1,heavy_combat:1,capital:2,enormous:4,base:4})){assert.equal(podLimit({class:shipClass,marineComplement:5}),limit);assert.equal(podLimit({class:shipClass,assaultShip:true}),limit*2);}assert.equal(podLimit({class:'lcv',assaultShip:true}),0);assert.equal(podLimit(null),0);});

import {MARINE_TABLES,boardingExplanation,boardingModifierParts,thresholdExplanation,operationalResult,CRASH_DAMAGE_TABLE} from '../shared/roll-presentation.mjs';
import {grappleRoll} from '../shared/grappling-claw-rules.mjs';
test('Marine tables cover every modified total, including natural ten and pending security decisions',()=>{
 const expected={
  delivery:{entered:'Marines enter',repelled:'Repelled',killed:'Marines killed'},
  rescue:{success:'Success','success-killed':'Success; Marines killed',retry:'Retry; casualty penalty +1',killed:'Marines killed'},
  satellite:{deactivated:'Deactivated','temporary-deactivation-killed':'Temporary deactivation; Marines killed',retry:'Retry; casualty penalty +1',killed:'Marines killed'}
 };
 for(const mission of Object.keys(MARINE_TABLES))for(let roll=1;roll<=10;roll++)for(let modifier=-6;modifier<=6;modifier++){
  const p=boardingExplanation(mission,modifier),total=roll+modifier,rows=p.rows.filter(([lo,hi])=>(lo===null||total>=lo)&&(hi===null||total<=hi));
  assert.equal(rows.length,1);
  const display=operationalResult(p,roll);
  if(mission==='sabotage'){
   const resolved=missionOutcome(mission,roll,modifier);
   if(total>=9)assert.ok(display.endsWith(resolved.outcome==='captured'?'Marines Captured':'Marines Killed'));
   else if(resolved.damageDice)assert.ok(display.includes(resolved.damageDice+'D6+2'));
  }else if(expected[mission]){
   const result=mission==='delivery'?deliveryOutcome(roll,modifier):missionOutcome(mission,roll,modifier);
   assert.ok(display.endsWith(expected[mission][result.outcome]));
  }else if(mission==='capture')assert.ok(display.endsWith(total<=5?'Hit':'Miss'));
 }
 assert.equal(operationalResult(boardingExplanation('delivery',-1,2),5),'Modified Total Before Security Officer Adjustment: 4');
 assert.deepEqual(boardingModifierParts({delivery:true,attackerSoldiers:2,defenderSoldiers:1,destroyedSection:true}),['Defender Soldiers +1','Attacker Soldiers −2','Destroyed Section −2']);
});
test('grappling and crash tables respect exact inclusive thresholds',()=>{
 for(let roll=1;roll<=20;roll++){
  const a=grappleRoll({sourceSpeed:3,targetSpeed:9,roll,expertHelmsman:true,targetClass:'base'});
  const p=thresholdExplanation({title:'Claw',threshold:a.difference+1,comparison:'atLeast',modifier:a.modifier});
  assert.ok(operationalResult(p,roll).endsWith(a.success?'Success':'Failure'));
  const c=crashLandingResult({boxes:9,armour:1,damage:0},{class:'capital',speed:0},20,roll,{headOn:true});
  const row=CRASH_DAMAGE_TABLE.find(([lo,hi])=>(lo===null||c.adjusted>=lo)&&(hi===null||c.adjusted<=hi));
  assert.equal(row[2],Math.round(c.fraction*100)+'%');
 }
});
test('D100 danger thresholds distinguish explosion from survival',()=>{
 for(const threshold of [0,3,25,100]){
  const p=thresholdExplanation({title:'Check',threshold,success:'Explosion',failure:'Survival'});
  for(let roll=1;roll<=100;roll++)assert.ok(operationalResult(p,roll).endsWith(roll<=threshold?'Explosion':'Survival'));
 }
});
