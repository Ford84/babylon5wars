import test from 'node:test';
import assert from 'node:assert/strict';
import {seededDie,simulateBattle,runSimulationMatrix,SCENARIOS} from '../scripts/ai-battle-simulation.mjs';

function assertHealthy(result){
 assert.equal(result.error,null,JSON.stringify(result));
 assert.ok(['finished','turn-limit'].includes(result.stop),JSON.stringify(result));
 assert.deepEqual(result.offBoardLive,[]);
 assert.ok(result.completedTurns>=1);
 assert.ok(result.actions>0);
}
function withoutTiming(r){const {timing,...rest}=r;return rest;}
test('seeded dice are reproducible and bounded for D10 and D20',()=>{
 const a=seededDie(42),b=seededDie(42);
 for(let i=0;i<100;i++){const sides=i%2?10:20,n=a(sides);assert.equal(n,b(sides));assert.ok(n>=1&&n<=sides);}
});
test('production AI fires against a passive opponent and the passive side never voluntarily fires',()=>{
 const result=simulateBattle('stationary',{seed:42,turnLimit:16,modes:{red:'basic',blue:'passive'}});
 console.log(JSON.stringify(result));
 assertHealthy(result);assert.ok(result.sides.red.shots>0);assert.equal(result.sides.blue.shots,0);
});
test('mirrored AI fight is reproducible and both sides fire',()=>{
 const a=simulateBattle('head-on',{seed:87,turnLimit:4}),b=simulateBattle('head-on',{seed:87,turnLimit:4});
 console.log(JSON.stringify(a));
 assertHealthy(a);assert.deepEqual(withoutTiming(a),withoutTiming(b));
 assert.ok(a.sides.red.shots>0);assert.ok(a.sides.blue.shots>0);
});
test('rear-facing, fast closing and damaged ships complete the bounded simulation',()=>{
 const results=runSimulationMatrix({names:['rear-facing','fast-approach','damaged-engine'],seeds:[42],turnLimit:3});
 for(const r of results){console.log(JSON.stringify(r));assertHealthy(r);}
});
test('simulation reports limits instead of mislabelling a truncated battle as a win',()=>{
 const r=simulateBattle('head-on',{seed:1,actionLimit:1});
 assert.equal(r.stop,'action-limit');assert.equal(r.winner,null);assert.equal(r.actions,1);
});
test('stress scenario deploys exactly 17 ships per side, with unique legal starting hexes',()=>{
 const rows=SCENARIOS['large-fleet'].rows();
 assert.equal(rows.length,34);assert.equal(rows.filter(x=>x.owner_id==='red').length,17);assert.equal(rows.filter(x=>x.owner_id==='blue').length,17);
 assert.equal(new Set(rows.map(x=>x.q+':'+x.r)).size,34);
});

test('specialised ships and multi-ship operations complete real combat turns',()=>{
 const results=runSimulationMatrix({names:['mixed-fleet','carrier','vorlon'],seeds:[42],turnLimit:3});
 for(const r of results){console.log(JSON.stringify(r));assertHealthy(r);}
 assert.ok(results[1].sides.red.fighterLaunches>0,'carrier must launch purchased fighters');
 assert.ok(results[2].sides.red.shots>0,'Vorlon must use its weapon ledger');
});

test('registered missile, energy mine, Confederation and First One engagements complete production AI turns',()=>{
 const results=runSimulationMatrix({names:['ballistic-missile','ballistic-mine','ballistic-confederation','ballistic-first-one'],seeds:[42],turnLimit:3});
 for(const r of results){console.log(JSON.stringify(r));assertHealthy(r);}
 assert.ok(results[0].phaseCounts.ballistic_launch>0,'missile engagement must reach ballistic launch');
 assert.ok(results[1].phaseCounts.ballistic_launch>0,'mine engagement must reach ballistic launch');
 assert.ok(results[0].sides.red.ballisticDispositions>0,'missiles must reach terminal resolution');
});
test('ballistic AI battle remains deterministic across JSON restoration after every action',()=>{
 const options={seed:87,turnLimit:3};
 const uninterrupted=simulateBattle('ballistic-missile',options);
 const restored=simulateBattle('ballistic-missile',{...options,reloadEveryAction:true});
 assertHealthy(uninterrupted);assertHealthy(restored);
 assert.deepEqual(withoutTiming(restored),withoutTiming(uninterrupted));
});

test('passive missile and mine ships decline offensive ballistic launches',()=>{
 for(const name of ['ballistic-missile','ballistic-mine']){
  const result=simulateBattle(name,{seed:42,turnLimit:3,modes:{red:'passive',blue:'passive'}});
  assertHealthy(result);
  assert.ok(result.phaseCounts.ballistic_launch>0);
  assert.equal(result.sides.red.ballisticDispositions,0);
  assert.equal(result.sides.blue.ballisticDispositions,0);
 }
});

 test('integrated ballistic AI fleet matrix completes bounded turns for both controllers across seeds',()=>{
 const results=runSimulationMatrix({names:['ballistic-missile','ballistic-mine','ballistic-confederation','ballistic-first-one'],seeds:[1,87],turnLimit:3});
 assert.equal(results.length,8);
 for(const result of results){
  console.log(JSON.stringify(result));
  assertHealthy(result);
  assert.ok(result.sides.red.actions>0&&result.sides.blue.actions>0);
  assert.ok(result.phaseCounts.ballistic_launch>0);
  if(result.stop==='turn-limit')assert.equal(result.completedTurns,3);
 }
 assert.ok(results.filter(r=>r.scenario==='ballistic-missile').some(r=>r.sides.red.ballisticDispositions>0));
 });

 test('specialist AI engagements recover identically after every authoritative action',()=>{
 for(const name of ['ballistic-mine','ballistic-confederation','ballistic-first-one']){
  const options={seed:42,turnLimit:3};
  const uninterrupted=simulateBattle(name,options);
  const recovered=simulateBattle(name,{...options,reloadEveryAction:true});
  assertHealthy(uninterrupted);assertHealthy(recovered);
  assert.deepEqual(withoutTiming(recovered),withoutTiming(uninterrupted),name);
 }
 });

test('permanent Blockade Runner completes production AI combat turns',()=>{
 for(const name of ['tfs-blockade-runner','tfs-blockade-runner-damaged']){
  const result=simulateBattle(name,{seed:42,turnLimit:3});
  console.log(JSON.stringify(result));assertHealthy(result);assert.ok(result.sides.red.shots>0);
  if(result.stop==='turn-limit')assert.equal(result.completedTurns,3);
 }
});
test('Blockade Runner AI battle survives authoritative JSON restoration',()=>{
 const options={seed:87,turnLimit:3};
 const a=simulateBattle('tfs-blockade-runner',options),b=simulateBattle('tfs-blockade-runner',{...options,reloadEveryAction:true});
 assertHealthy(a);assertHealthy(b);assert.deepEqual(withoutTiming(a),withoutTiming(b));
});

// Each scenario is independently reported; an early failure must not hide later cases.
function assertStationFireOrBallisticDestruction(result){
 if(result.sides.red.shots>0)return;
 const trace=result.stationTrace;
 const planned=trace.find(e=>e.type==='research_fire_plan'&&e.shipId==='r1'&&!e.condition.shipDestroyed&&e.finalShots.some(s=>s.role==='offensive'));
 assert.ok(planned,'Live station must declare offensive fire');
 const destroyedAt=trace.findIndex(e=>e.type==='ballistic_damage_resolved'&&e.turn===planned.turn&&e.outcomes.some(o=>o.targetId==='r1'&&o.trace.some(d=>d.systemId==='reactor_primary'&&d.destroyed)));
 assert.ok(destroyedAt>trace.indexOf(planned),'Primary reactor must be destroyed after declaration');
 const resolution=trace.slice(destroyedAt+1).find(e=>e.type==='weapons_fired'&&e.turn===planned.turn);
 assert.ok(resolution,'Conventional resolution must follow destruction');
 assert.ok(!resolution.attacks.some(a=>a.shipId==='r1'),'Destroyed station must not fire');
 assert.equal(result.sides.red.destroyed,1);
 assert.equal(result.winner,'blue');
 assert.equal(result.stop,'finished');
}
for(const name of ['freedom-single','freedom-crossfire','freedom-missile','freedom-fighter','freedom-combined','freedom-damaged']){
 test('Freedom siege: '+name,()=>{
  const result=simulateBattle(name,{seed:42,turnLimit:SCENARIOS[name].turns});
  console.log(JSON.stringify(result));
  assertHealthy(result);
  assert.equal(result.stationTranslated,false);
  assert.ok(result.sides.red.actions>0&&result.sides.blue.actions>0);
  if(result.stop==='turn-limit')assert.equal(result.completedTurns,SCENARIOS[name].turns);
  if(['freedom-missile','freedom-combined','freedom-damaged'].includes(name)){
   assert.ok(result.sides.blue.ballisticDispositions>0,'Missiles must reach terminal resolution');
   assertStationFireOrBallisticDestruction(result);
  }else assert.ok(result.sides.red.shots>0,name+' must fire');
  if(name==='freedom-fighter'&&result.sides.blue.fighterLaunches===0){
   assert.equal(result.sides.blue.destroyed,1);
   assert.equal(result.winner,'red');
   assert.equal(result.phaseCounts.hangar??0,0,'Carrier must have been destroyed before its launch opportunity');
  }
 });
}

 test('Freedom fighter siege: surviving carrier launches against a passive station',()=>{
 const result=simulateBattle('freedom-fighter',{seed:42,turnLimit:3,modes:{red:'passive',blue:'basic'}});
 assertHealthy(result);assert.equal(result.stationTranslated,false);
 assert.ok(result.sides.blue.fighterLaunches>0,JSON.stringify(result));
 });

// SA10: use the canonical seven-vessel roster, not a reduced proxy fleet.
test('SA10: Freedom Station against all seven House Churio vessels',()=>{
 const rows=SCENARIOS['freedom-churio'].rows();
 assert.equal(rows.length,8);
 assert.deepEqual(rows.filter(r=>r.owner_id==='blue').map(r=>r.label),['Varla Prido','Harlock','Havelock','Coalarlis','Vacelini','Garaele',"Eperre'lea"]);
 assert.equal(new Set(rows.map(r=>r.q+':'+r.r)).size,8);
 const result=simulateBattle('freedom-churio',{seed:42,turnLimit:5});
 console.log(JSON.stringify(result));
 assertHealthy(result);
 assert.equal(result.stationTranslated,false);
 assert.ok(result.sides.red.actions>0&&result.sides.blue.actions>0);
 if(result.stop==='turn-limit')assert.equal(result.completedTurns,5);
 assertStationFireOrBallisticDestruction(result);
});

 test('SA10.2A: equipped siege records initial inventories and station fighter launches',()=>{
 const result=simulateBattle('freedom-churio-equipped',{seed:42,turnLimit:3});
 console.log(JSON.stringify({scenario:result.scenario,inventory:result.siegeInventory,launches:result.siegeLaunches,hangars:result.siegeHangars,stop:result.stop,error:result.error,completedTurns:result.completedTurns}));
 assertHealthy(result);
 assert.equal(result.stationTranslated,false);
 assert.equal(result.siegeInventory.length,8);
 const station=result.siegeInventory.find(x=>x.id==='r1');
 assert.equal(station.fighters,48);
 assert.equal(station.shuttles,8);
 assert.equal(result.siegeInventory.find(x=>x.id==='b1').fighters,13);
 assert.ok(result.siegeLaunches.some(x=>x.shipId==='r1'&&x.turn<=2),'Equipped station must launch surviving fighters promptly after resolving compulsory hangar losses');
 // Turn-one incoming fire can impose mandatory hangar losses before the station's
 // hangar action. Those losses must be resolved before launch on the next turn.
 if(!result.siegeLaunches.some(x=>x.shipId==='r1'&&x.turn===1))assert.ok(result.siegeHangars.some(x=>x.turn===1&&x.lossRequired>0),'A delayed launch requires compulsory turn-one hangar losses');
 });

// SA10.2E: exercise generic stationary doctrine across independent threats.
// Seed 42 is already covered above; include it here for a uniform matrix.
for(const name of ['freedom-single','freedom-crossfire','freedom-missile','freedom-fighter','freedom-combined','freedom-damaged','freedom-churio','freedom-churio-equipped']){
 for(const seed of [1,42,87]){
  test('SA10.2E: '+name+' seed '+seed,()=>{
   const result=simulateBattle(name,{seed,turnLimit:SCENARIOS[name].turns});
   console.log(JSON.stringify({scenario:name,seed,stop:result.stop,error:result.error,winner:result.winner,completedTurns:result.completedTurns,sides:result.sides,stationTranslated:result.stationTranslated}));
   assertHealthy(result);
   assert.equal(result.stationTranslated,false);
   assert.ok(result.sides.red.actions>0&&result.sides.blue.actions>0);
   if(result.stop==='turn-limit')assert.equal(result.completedTurns,SCENARIOS[name].turns);
  });
 }
}
