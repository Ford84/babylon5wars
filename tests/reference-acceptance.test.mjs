import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {powerBudget,extraEWCost,ewAllocation,initiative,initiativeOrder} from '../shared/preturn.mjs';
import {validateEWAllocation,ewAttackModifier} from '../shared/ew-combat.mjs';
import {jammerTargeting} from '../shared/jammers.mjs';
import {weaponRangePenalty,resolveToHit} from '../shared/weapon-targeting.mjs';
import {rateReadiness} from '../shared/weapon-rate-of-fire.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

// Independent transcription from supplied minbari.zip, Ships of the Fleet,
// original PDF p1. Values are intentionally NOT generated from runtime data.
// The PDF bytes were separately hashed and the printed sheets visually read.
// A partial reference must never be labelled complete source acceptance.
const speed=[1,2,3,4,5,6,7,8,9,10,11,12];
const fourThirds=[2,3,4,6,7,8,10,11,12,14,15,16];
const twoThirds=[1,2,2,3,4,4,5,6,6,7,8,8];
const numbers=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const defence=(f,s)=>({forward:f,aft:f,port:s,starboard:s});
const mount=(numbers,weaponId,armour,damageBoxes)=>numbers.map(mountNumber=>({mountNumber,weaponId,armour,damageBoxes}));
const references=[
 {id:'minbari-ashinta-v2-2e-sf',member:'minbari ashinta close escort.pdf',sha:'a4f3139f97b17f9e0f04815cd1875c9f438f850d51d3f3525df7e7956e29bec9',
  values:{class:'heavy_combat',serviceYear:2066,combatPoints:850,rammingFactor:190,jumpDelay:12,initiativeBonus:7,extraPower:8,sensorStrength:12,engineEfficiency:{power:3,thrust:1},accelerationCost:3,pivotCost:[3,3],rollCost:[3,3],turnCost:speed,turnDelay:twoThirds,defence:defence(14,17),graviticDrive:true,hangarRate:2,'hangar.fighters':0,'hangar.flyers':2},
  mounts:[...mount(numbers(1,11),'fusion-cannon',3,8),...mount([12,13],'electro-pulse-gun',2,6)],
  charts:{forward:[[1,3,'retro_thrust'],[4,8,'fusion_cannon'],[9,10,'electro_pulse_gun'],[11,18,'forward_structure'],[19,20,'primary']],aft:[[1,6,'main_thrust'],[7,12,'fusion_cannon'],[13,18,'aft_structure'],[19,20,'primary']],primary:[[1,7,'primary_structure'],[8,9,'side_thrust'],[10,10,'jump_drive'],[11,12,'jammer'],[13,14,'sensors'],[15,16,'engine'],[17,17,'hangar'],[18,19,'reactor'],[20,20,'command']]}},
 {id:'minbari-grey-sharlin-v2-2e-sf',member:'minbari grey sharlin.pdf',sha:'63bf07d0775d32e9da83278fec66f3bb989e413b2529bb5858188a03838bf038',
  values:{class:'capital',serviceYear:2058,combatPoints:2100,rammingFactor:440,jumpDelay:10,initiativeBonus:1,extraPower:0,sensorStrength:14,engineEfficiency:{power:4,thrust:1},accelerationCost:5,pivotCost:[5,5],rollCost:[4,4],turnCost:fourThirds,turnDelay:speed,defence:defence(15,19),graviticDrive:true,hangarRate:12,'hangar.fighters':24,'hangar.flyers':4,uniqueVessel:true},
  mounts:[...mount(numbers(1,6),'neutron-laser',4,10),...mount(numbers(7,24),'fusion-cannon',3,8),...mount([25],'electro-pulse-gun',2,6)]},
 {id:'minbari-neshatan-v2-2e-sf',member:'minbari neshatan gunship.pdf',sha:'49627c8e548c0f133bddb620b613c77b6acb1b9f810f27c7f917138080597a19',
  values:{class:'capital',serviceYear:2251,combatPoints:2300,rammingFactor:350,jumpDelay:10,initiativeBonus:1,extraPower:-6,sensorStrength:12,engineEfficiency:{power:4,thrust:1},accelerationCost:5,pivotCost:[5,5],rollCost:[5,5],turnCost:fourThirds,turnDelay:fourThirds,defence:defence(16,19),graviticDrive:true,hangarRate:2,'hangar.fighters':0,'hangar.flyers':2,limitedDeploymentPercent:33},
  mounts:[...mount(numbers(1,10),'neutron-laser',4,10),...mount(numbers(11,15),'fusion-cannon',3,8)]}
];
const at=(record,path)=>path.split('.').reduce((v,k)=>v?.[k],record);
function compareSource(h,r){
 const mismatches=[];
 const check=(field,expected,actual)=>{if(!isDeepStrictEqual(actual,expected))mismatches.push({field,expected,actual});};
 check('id',r.id,h?.id);
 check('source.sha256',r.sha,h?.source?.sha256);
 check('source.archiveMember','Minbari/Ships of the Fleet/'+r.member,h?.source?.archiveMember);
 check('source.revision','Version 2: 2E/SF',h?.source?.revision);
 for(const [field,expected] of Object.entries(r.values))check(field,expected,at(h,field));
 const actual=(h?.weaponMounts??[]).map(({mountNumber,weaponId,armour,damageBoxes})=>({mountNumber,weaponId,armour,damageBoxes})).sort((a,b)=>a.mountNumber-b.mountNumber);
 check('weaponMounts',r.mounts,actual);
 if(r.charts)check('hitCharts',r.charts,h?.hitCharts);
 return mismatches;
}
for(const r of references)test('SOURCE SCS p1: '+r.id,()=>assert.deepEqual(compareSource(hullProfile(r.id),r),[]));
test('source audit detects plausible but internally consistent wrong inputs',()=>{
 const r=references[0],h=hullProfile(r.id);assert.deepEqual(compareSource(h,r),[]);
 for(const [field,mutate] of [
  ['combatPoints',x=>x.combatPoints++],['sensorStrength',x=>x.sensorStrength++],
  ['defence',x=>x.defence.forward++],['turnDelay',x=>x.turnDelay[0]++],
  ['hangar.flyers',x=>x.hangar.flyers++],['weaponMounts',x=>{x.weaponMounts[0].armour++;const s=x.scs.systems.find(s=>s.id===x.weaponMounts[0].id);s.armour++;}],
  ['hitCharts',x=>{x.hitCharts.forward[0][2]='fusion_cannon';}]
 ]){const copy=structuredClone(h);mutate(copy);assert.ok(compareSource(copy,r).some(d=>d.field===field),'Missed deliberate wrong '+field);}
});
test('SOURCE weapon cards: original Minbari SCS p1, not catalogue-derived',()=>{
 const cases={
  'fusion-cannon':{class:'Molecular',modes:['Standard'],powerRequired:1,damage:'1d10+9',rangePenaltyPerHex:-1,rangeHexesPerStep:1,fireControl:[3,3,4],intercept:-2,armingTurns:1,'firingOptions.0.damageDice':{count:1,sides:10,bonus:9,perHex:0}},
  'neutron-laser':{class:'Laser',modes:['Raking','Piercing','Sustained'],powerRequired:6,damage:'4d10+15',rangePenaltyPerHex:-1,rangeHexesPerStep:4,fireControl:[4,4,1],intercept:null,armingTurns:3,'firingOptions.0.damageDice':{count:4,sides:10,bonus:15,perHex:0}},
  'electro-pulse-gun':{class:'Electromagnetic',powerRequired:3,rangePenaltyPerHex:-3,rangeHexesPerStep:1,fireControl:[null,null,3],intercept:null,armingTurns:2,effect:'forced-dropout'}
 };
 for(const [id,fields] of Object.entries(cases))for(const [path,expected] of Object.entries(fields))assert.deepEqual(at(WEAPON_CATALOG[id],path),expected,id+'.'+path);
});
// Official Rules Compendium (2000), printed pp10–17 / PDF pp11–18.
// Fixed published examples plus independently calculated boundary cases.
test('RULE p10–11: destroyed systems never supply spare power; shortages force shutdown',()=>{
 assert.deepEqual(powerBudget({extraPower:-2,systems:[{power:2,destroyed:true}]}),{available:-2,recovered:0,shortage:2,reactorShutdown:true});
 assert.throws(()=>powerBudget({extraPower:-2,systems:[{power:2,destroyed:true,deactivated:true}]}));
 assert.throws(()=>powerBudget({systems:[{power:0,deactivatable:false,deactivated:true}]}));
 assert.deepEqual(powerBudget({extraPower:-2,systems:[{power:2,deactivated:true}]}),{available:0,recovered:2,shortage:0,reactorShutdown:false});
});
test('RULE p12–13: initiative speed, launch, cumulative penalties and ties',()=>{
 for(const [speed,expected] of [[0,7],[1,9],[2,11],[3,13],[4,15],[5,17],[10,17]])assert.equal(initiative({roll:10,bonus:7,speed}).total,expected);
 assert.equal(initiative({roll:10,bonus:7,speed:3,launchPenalty:-4,otherModifier:-2,voluntaryReduction:3}).total,4);
 assert.equal(initiative({roll:10,speed:0,immobile:true}).total,10);
 assert.throws(()=>initiative({roll:10,voluntaryReduction:21}));
 assert.deepEqual(initiativeOrder([{id:'a',total:12,bonus:6},{id:'b',total:12,bonus:0},{id:'c',total:3,bonus:0}]).units.map(x=>x.id),['c','b','a']);
 assert.deepEqual(initiativeOrder([{id:'a',total:12,bonus:6},{id:'b',total:12,bonus:6}]).unresolved,[['a','b']]);
});
test('RULE p14: extra EW uses original sensor rating, including damaged arrays',()=>{
 assert.equal(extraEWCost(8,1),9);assert.equal(extraEWCost(8,2),19);
 for(const [current,purchased,total,powerCost] of [[6,1,7,9],[0,1,1,9],[-1,1,0,9],[-1,2,1,19]]) {
  const a=ewAllocation({sensors:[{original:8,current}],extra:[purchased]});assert.equal(a.total,total);assert.equal(a.powerCost,powerCost);
 }
 assert.throws(()=>ewAllocation({sensors:[{original:8,current:8},{original:4,current:4}],extra:[0,1]}));
 assert.throws(()=>ewAllocation({sensors:[{original:8,current:8,active:false}],extra:[1]}));
});
test('RULE p15: allocate EW from one pool; double rounded penalty, not distance',()=>{
 assert.equal(validateEWAllocation({available:8,defensive:3,offensive:{a:2,b:3}}).unspent,0);
 for(const invalid of [{available:8,defensive:9},{available:8,defensive:3,offensive:{a:6}},{available:8,offensive:{a:-1}},{available:8,defensive:1.5}])assert.throws(()=>validateEWAllocation(invalid));
 for(const [range,expected] of [[0,0],[1,-1],[2,-1],[3,-2],[4,-2],[5,-3]]) {
  const penalty=weaponRangePenalty({range,penaltyPerStep:-1,hexesPerStep:2});
  assert.equal(penalty||0,expected);
  assert.equal(ewAttackModifier({rangePenalty:penalty}).adjustedRangePenalty||0,expected*2||0);
  assert.equal(ewAttackModifier({attackerOffensive:1,targetDefensive:3,rangePenalty:penalty}).total,expected-2);
 }
});
test('RULE p17: jammer denies lock-on but not OEW; halves ballistic launch range',()=>{
 const j=jammerTargeting({baseRangePenalty:-2,offensiveEW:3,jammer:{installed:true},maximumLaunchRange:15});
 assert.equal(j.lockOn,false);assert.equal(j.rangePenalty,-4);assert.equal(j.offensiveEW,3);assert.equal(j.maximumLaunchRange,7);
 for(const jammer of [{installed:true,powered:false},{installed:true,destroyed:true},{installed:true,penetrates:true}]){
  const r=jammerTargeting({baseRangePenalty:-2,offensiveEW:3,jammer,maximumLaunchRange:15});
  assert.equal(r.lockOn,true);assert.equal(r.rangePenalty,-2);assert.equal(r.maximumLaunchRange,15);
 }
});
test('RULE p10 and printed Neutron Laser card: three-turn rearming; reset after power loss',()=>{
 const weapon=WEAPON_CATALOG['neutron-laser'];
 for(const [turn,lastFiredTurn,lastActivatedTurn,ready] of [[2,1,1,false],[3,1,1,false],[4,1,1,true],[4,1,3,false],[5,1,3,true]])assert.equal(rateReadiness({weapon,turn,history:{lastFiredTurn,lastActivatedTurn}}).ready,ready);
});
test('RULE hit-roll boundary: legal d20 inputs, exact threshold, failed roll',()=>{
 const preview={readyForHitRoll:true,hitOnD20AtOrBelow:7};
 for(let roll=1;roll<=20;roll++)assert.equal(resolveToHit(preview,roll).hit,roll<=7);
 for(const roll of [0,21,1.5,NaN])assert.throws(()=>resolveToHit(preview,roll));
 assert.throws(()=>resolveToHit({...preview,readyForHitRoll:false},1));
});
function freshBattle(){
 return createBattle([{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
}
test('COMMAND: reject invalid power and EW at authoritative battle boundary',()=>{
 const send=(s,p,c,roll=5)=>executeBattle(s,p,c,()=>roll);
 let s=freshBattle();
 for(const c of [{type:'power',purchasedThrust:-1},{type:'power',extraEW:999},{type:'power',deactivated:['not-a-system']}])assert.throws(()=>send(structuredClone(s),'p1',c));
 s=send(s,'p1',{type:'power'});s=send(s,'p2',{type:'power'});
 s=send(s,'p1',{type:'initiative'},2);s=send(s,'p2',{type:'initiative'},7);
 for(const c of [{type:'ew',defensive:999},{type:'ew',offensive:{a:1}},{type:'ew',offensive:{missing:1}},{type:'ew',offensive:{b:-1}}])assert.throws(()=>send(structuredClone(s),'p1',c));
 s=send(s,'p1',{type:'ew',defensive:4,offensive:{b:4}});s=send(s,'p2',{type:'ew',defensive:8});
 assert.equal(s.phase,'movement');assert.equal(s.ships[0].private_state.trial.ewAllocation.defensive,4);
});
test('COVERAGE: report independent source gaps without certifying them',t=>{
 const ids=new Set(references.map(r=>r.id));
 const report=HULL_PROFILES.map(h=>({id:h.id,source:ids.has(h.id)?'partial':'unverified',unverified:ids.has(h.id)?['all system tracks','all firing arcs','visual fidelity','complete rule and command coverage',...(!references.find(r=>r.id===h.id).charts?['hit charts']:[])]:['independent SCS/FCS transcription','visual fidelity','complete rule and command coverage']}));
 t.diagnostic(JSON.stringify({completeSourceAudits:0,partialSourceAudits:report.filter(r=>r.source==='partial').length,unverifiedHulls:report.filter(r=>r.source==='unverified').length,fullyAccepted:false,report}));
});
