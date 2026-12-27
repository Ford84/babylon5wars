import test from 'node:test';
import assert from 'node:assert/strict';
import {federationConstellationPropulsionHull} from '../shared/federation-constellation-propulsion.mjs';
import {turnChartDivisor,turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
import {speedThrustCost} from '../shared/movement-rules.mjs';
import {impulseEmergency} from '../shared/impulse-drive.mjs';
import {initialWarpDrive,declareWarp,disableWarpEngine,resolveWarpDeparture,updateWarpEngines} from '../shared/warp-drive.mjs';
const h=federationConstellationPropulsionHull();
test('Federation original movement and nominal engine power',()=>{
 for(let speed=-60;speed<=60;speed++){
  assert.equal(turnCostAtSpeed(speed,h.turnCost,turnChartDivisor(h,'turnCost',2)),Math.abs(speed)===0?1:Math.abs(speed)<=12?[1,2,2,3,4,4,5,6,6,7,7,8][Math.abs(speed)-1]:Math.ceil(Math.abs(speed)*2/3));
  assert.equal(vorchanTurnDelayAtSpeed(speed,h.turnDelay,turnChartDivisor(h,'turnDelay',3)),Math.abs(speed)===0?0:Math.abs(speed)<=12?[1,2,2,3,4,4,5,6,6,7,7,8][Math.abs(speed)-1]:Math.ceil(Math.abs(speed)*2/3));
  for(const change of [-2,2])assert.equal(speedThrustCost({speed,change,accelCost:h.accelerationCost,decelCost:h.decelerationCost}),6);
 }
 const engine=h.scs.systems.find(s=>s.id==='engine');
 assert.equal(engine.powerRequired,engine.iconValue*h.engineEfficiency.power);
 assert.equal(h.extraPower,0);assert.equal(h.jumpDelay,undefined);
});
test('all three original impulse thrusters must be destroyed',()=>{
 const tracks=Object.fromEntries(h.impulseDrive.thrusterIds.map(id=>[id,{marked:9}]));
 const trial={condition:{damage:{tracks}}};
 tracks.aft_thrust_3.marked=8;assert.equal(impulseEmergency(h,trial),false);
 tracks.aft_thrust_3.marked=9;assert.equal(impulseEmergency(h,trial),true);
});
test('original warp delay and independent nacelle damage',()=>{
 const engines=h.scs.systems.filter(s=>s.kind==='warp-engine');
 assert.deepEqual(engines.map(e=>e.boxes),[26,26,26,26]);
 const initial=initialWarpDrive({delay:h.warpDrive.delay,readyTurn:1,engines});
 const damaged=updateWarpEngines(initial,{turn:1,marked:{warp_1:26}});
 assert.equal(damaged.readyTurn,3);
 const disabled=disableWarpEngine(initial,{id:'warp_2',turn:1});
 const declared=declareWarp(disabled,{turn:2,phase:'turn-start',authorized:true});
 const result=resolveWarpDeparture(declared,{turn:2,rolls:{warp_1:100,warp_3:100,warp_4:100}});
 assert.equal(result.departed,true);assert.equal(result.checks.length,3);
 assert.equal(initial.delay,5);
});

import {regenerativeConfig,initialRegenerativeShields,absorbRegenerativeVolleys,planRegenerativePower,adjustRegenerativeCoverage} from '../shared/regenerative-shields.mjs';
test('converted Federation shields retain forty strength per facing and Confederate absorption',()=>{
 const c=regenerativeConfig(h),s=initialRegenerativeShields(c);
 assert.equal(c.absorption,10);
 assert.equal(Object.values(s.strength).reduce((a,b)=>a+b,0),160);
 const hit=absorbRegenerativeVolleys(s,{face:'forward',absorption:c.absorption,volleys:[15,7,30]});
 assert.deepEqual(hit.volleys.map(v=>v.damage),[5,0,20]);
 assert.equal(hit.state.strength.forward,13);
 assert.equal(hit.state.strength.aft,40);
 const plan=planRegenerativePower(c,hit.state,{turn:1,orders:{extraRegeneration:{regen_0:2},allocations:{regen_0:{forward:6}}}});
 assert.equal(plan.power,2);
 assert.equal(plan.state.strength.forward,19);
 const collapsed=adjustRegenerativeCoverage(plan.state,{generatorOnline:false,coverage:plan.state.plan.coverage});
 assert.deepEqual(Object.values(collapsed.strength),[0,0,0,0]);
});

import {calculateReactorBudget,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {applyReactorCritical} from '../shared/reactor-critical-effects.mjs';
test('converted shield and propulsion loads use shared reactor surplus',()=>{
 const fixed=fixedSystemPower(h);
 assert.equal(fixed.engine,27);
 assert.equal(fixed.regen_generator,36);
 assert.equal(Object.values(fixed).reduce((a,b)=>a+b,0),103);
 assert.equal(calculateReactorBudget({hull:h}).unusedPower,0);
 assert.throws(()=>calculateReactorBudget({hull:h,purchasedThrust:1}),/Insufficient/);
 const budget=calculateReactorBudget({hull:h,deactivated:['regen_generator'],purchasedThrust:2,shieldPower:0});
 assert.equal(budget.thrustPower,6);
 assert.equal(budget.unusedPower,30);
 assert.throws(()=>calculateReactorBudget({hull:h,deactivated:['engine'],purchasedThrust:1}),/Offline impulse/);
 const critical=applyReactorCritical({effects:{reactorLoss:0},damage:{}},h,15);
 assert.equal(critical.loss,4);
 assert.equal(calculateReactorBudget({hull:h,deactivated:['regen_generator'],reactorLoss:critical.loss}).unusedPower,32);
});

 // Stage 4A: source transcription and exhaustive d20 coverage; no live routing yet.
test('original Federation hit tables cover each d20 result exactly once',()=>{
 const charts={
 forward:[[1,3,'projector'],[4,5,'photon'],[6,9,'medium_phaser'],[10,18,'forward_structure'],[19,20,'primary']],
 aft:[[1,3,'aft_thrusters'],[4,5,'projector'],[6,7,'photon'],[8,8,'light_phaser'],[9,12,'warp_nacelles'],[13,18,'aft_structure'],[19,20,'primary']],
 primary:[[1,8,'primary_structure'],[9,9,'tractor'],[10,11,'shield_generator'],[12,13,'sensors'],[14,15,'hangar'],[16,17,'engine'],[18,19,'reactor'],[20,20,'command']]
 };
 assert.deepEqual(h.hitCharts,charts);
 for(const chart of Object.values(h.hitCharts)){
  assert.deepEqual(chart.flatMap(([lo,hi])=>Array.from({length:hi-lo+1},(_,i)=>lo+i)),Array.from({length:20},(_,i)=>i+1));
 }
});

import {initialBattleWarp,reconcileBattleWarpDamage,disableBattleWarpEngine} from '../shared/battle-warp.mjs';
import {thrusterCriticalEffects,effectiveThrusterRating} from '../shared/thruster-criticals.mjs';
import {engineCriticalOutcome} from '../shared/system-critical-outcomes.mjs';
test('Stage 4D: mapped nacelle damage reaches shared battle warp checkpoint',()=>{
 const ids=h.hitLocationOverrides.aft.warp_nacelles;
 assert.deepEqual(ids,h.warpDrive.engineIds);
 const tracks=Object.fromEntries(ids.map(id=>[id,{marked:0}]));
 const trial={condition:{damage:{tracks,warpDrive:initialBattleWarp(h)}}};
 tracks[ids[0]].marked=h.scs.systems.find(s=>s.id===ids[0]).boxes;
 const next=reconcileBattleWarpDamage(trial,1);
 assert.equal(next.condition.damage.warpDrive.readyTurn,3);
 assert.equal(reconcileBattleWarpDamage(next,1).condition.damage.warpDrive.readyTurn,3);
 const disabled=disableBattleWarpEngine(next,{id:ids[1],turn:1});
 assert.equal(disabled.condition.damage.warpDrive.engines[ids[1]].disabled,true);
});
test('Stage 4D: mapped impulse thrusters use gravitic critical rules',()=>{
 assert.deepEqual(h.hitLocationOverrides.aft.aft_thrusters,h.impulseDrive.thrusterIds);
 for(const id of h.impulseDrive.thrusterIds){
  const s=h.scs.systems.find(x=>x.id===id);
  const first=thrusterCriticalEffects({total:25,graviticDrive:h.graviticDrive});
  assert.equal(first.ignored,true);
  assert.equal(effectiveThrusterRating(s.iconValue,first.effects),s.iconValue-1);
  const second=thrusterCriticalEffects({total:20,graviticDrive:h.graviticDrive,effects:first.effects});
  assert.equal(second.effects.efficiencyLosses,1);
 }
 assert.equal(engineCriticalOutcome(15).engineLoss,2);
});

import {regenerativeProjectorCritical} from '../shared/regenerative-shields.mjs';
test('Stage 4E: hit location groups resolve to installed shield systems',()=>{
 const c=regenerativeConfig(h);
 const ids=[...h.hitLocationOverrides.forward.projector,...h.hitLocationOverrides.aft.projector];
 assert.deepEqual([...ids].sort(),c.projectors.map(p=>p.id).sort());
 assert.deepEqual(h.hitLocationOverrides.primary.shield_generator,[c.generatorId]);
 for(const id of ids)assert.equal(h.scs.systems.find(s=>s.id===id).kind,'regenerative-projector');
});
test('Stage 4E: projector criticals reduce regeneration and destruction collapses unsupported facing',()=>{
 const c=regenerativeConfig(h),initial=initialRegenerativeShields(c);
 const id=c.projectors[0].id,face=c.projectors[0].coverage[0];
 const first=regenerativeProjectorCritical(initial,id,16);
 assert.equal(first.state.losses[id],1);
 const second=regenerativeProjectorCritical(first.state,id,20);
 assert.equal(second.state.losses[id],3);
 const plan=planRegenerativePower(c,second.state,{turn:1});
 assert.equal(plan.state.plan.projectors[id].rate,1);
 const fatal=regenerativeProjectorCritical(plan.state,id,25);
 assert.equal(fatal.destroyed,true);
 const next=planRegenerativePower(c,fatal.state,{turn:2,dead:[id]});
 const adjusted=adjustRegenerativeCoverage(next.state,{generatorOnline:true,coverage:next.state.plan.coverage});
 assert.equal(adjusted.strength[face],0);
 for(const f of Object.keys(adjusted.strength).filter(f=>f!==face))assert.equal(adjusted.strength[f],40);
});
test('Stage 4E: generator shutdown removes coverage and restored coverage starts empty',()=>{
 const c=regenerativeConfig(h),s=initialRegenerativeShields(c);
 const off=planRegenerativePower(c,s,{turn:1,deactivated:[c.generatorId]});
 const collapsed=adjustRegenerativeCoverage(off.state,{generatorOnline:false,coverage:off.state.plan.coverage});
 assert.deepEqual(Object.values(collapsed.strength),[0,0,0,0]);
 const restored=planRegenerativePower(c,collapsed,{turn:2,orders:{allocations:{regen_0:{forward:4}}}});
 assert.equal(restored.state.strength.forward,4);
 assert.equal(restored.state.strength.aft,0);
});

import {shockReactorCapacityForHull} from '../shared/advanced-ship-state.mjs';
test('Stage 4F: provisional installed loads determine nominal reactor capacity',()=>{
 const fixed=fixedSystemPower(h);
 assert.equal(shockReactorCapacityForHull(h),103);
 for(const n of [1,2,3,4])assert.equal(fixed['phaser_'+n],3);
 for(const n of [5,6,7,8])assert.equal(fixed['photon_'+n],4);
 for(const n of [9,10])assert.equal(fixed['phaser_'+n],2);
 for(const p of h.regenerativeShields.projectors)assert.equal(fixed[p.id],2);
 assert.equal(calculateReactorBudget({hull:h}).availablePower,0);
});
test('Stage 4F: released weapon power is shared across extra demands',()=>{
 const deactivated=['photon_5','photon_6','phaser_1'];
 const budget=calculateReactorBudget({hull:h,deactivated,purchasedThrust:1,ewPower:2,shieldPower:2,tractorPower:1,sustainedPower:1});
 assert.equal(budget.availablePower,11);
 assert.equal(budget.requiredPower,9);
 assert.equal(budget.unusedPower,2);
 assert.throws(()=>calculateReactorBudget({hull:h,deactivated,purchasedThrust:4}),/Insufficient/);
});
test('Stage 4F: reactor damage and shutdown constrain available power',()=>{
 assert.throws(()=>calculateReactorBudget({hull:h,reactorLoss:4}),/shortage/i);
 assert.equal(calculateReactorBudget({hull:h,reactorLoss:4,deactivated:['photon_5']}).unusedPower,0);
 assert.equal(calculateReactorBudget({hull:h,destroyedSystems:['reactor']}).reactorShutdown,true);
 assert.equal(calculateReactorBudget({hull:h,shutdown:true}).availablePower,0);
 assert.throws(()=>calculateReactorBudget({hull:h,shutdown:true,deactivated:['photon_5'],shieldPower:1}),/Insufficient/);
 assert.throws(()=>calculateReactorBudget({hull:h,destroyedSystems:['photon_5'],deactivated:['photon_5']}),/Destroyed systems/);
});

test('Stage 4G: scoped Federation hull enters automated battle power and initiative phases',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {newCondition,projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialiseAdvancedState}=await import('../shared/advanced-ship-state.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const {createBattle,executeBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const {damageSystemCandidates}=await import('../shared/vorchan-damage.mjs');
 const hull={...h,weapons:[],weaponMounts:[]};
 setHullScopeResolver(()=>new Map([[hull.id,hull]]));
 try{
  const reached=new Set();
  for(const [section,chart] of Object.entries(hull.hitCharts))
   for(const [, ,token] of chart)if(token!=='primary')
    for(const id of damageSystemCandidates(token,section,hull.id))reached.add(id);
  assert.deepEqual(hull.scs.systems.filter(s=>!reached.has(s.id)).map(s=>s.id),[]);
  const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
  let battle=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
  const ship=battle.ships.find(x=>x.id==='a');
  ship.public_state.libraryId=hull.id;
  ship.private_state.trial=projectTrial({libraryId:hull.id,condition:newCondition(hull.id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,hull.id)},1);
  assert.equal(ship.private_state.trial.condition.damage.regenerativeShields.strength.forward,40);
  assert.ok(ship.private_state.trial.condition.damage.warpDrive);
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'power'},()=>1);
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'initiative'},()=>1);
  assert.notEqual(battle.phase,'power');
  assert.notEqual(battle.phase,'initiative');
  assert.equal(battle.ships.find(x=>x.id==='a').private_state.trial.libraryId,hull.id);
 }finally{setHullScopeResolver(()=>null);}
});

import {readFileSync} from 'node:fs';
import {federationConstellationDamageTracks} from '../shared/federation-constellation-damage-overlay.mjs';
import {federationShieldIndicators} from '../shared/federation-constellation-shield-overlay.mjs';
const source=readFileSync(new URL('../docs/historical-scs/constellation/original-schematic.svg',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../docs/historical-scs/constellation/component-vectors.json',import.meta.url),'utf8'));
test('Stage 5E: original page geometry, outlined glyphs and tagged arcs are retained',()=>{
 assert.match(source,/viewBox="0 0 612 792"/);
 assert.equal([...source.matchAll(/<path id="scs-actual-glyph-/g)].length,177);
 assert.equal([...source.matchAll(/<text\b/g)].length,0);
 const arcs=manifest.components.filter(c=>c.layers.arc);
 assert.equal(arcs.length,18);
 for(const c of arcs){
  const tags=[...source.matchAll(/<[^>]+data-scs-vector="[^"]+"[^>]*>/g)].map(m=>m[0]);
  assert.equal(tags.filter(t=>t.includes('data-scs-vector="'+c.id+'"')&&t.includes('data-layer="arc"')).length,9);
 }
});
test('Stage 5E: original damage cell identifiers match the provisional hull',()=>{
 const h=federationConstellationPropulsionHull();
 const cells=new Set([...source.matchAll(/data-source-cell="([^"]+)"/g)].map(m=>m[1]));
 assert.equal(cells.size,402);
 assert.equal(federationConstellationDamageTracks.length,31);
 for(const t of federationConstellationDamageTracks){
  assert.equal(h.scs.systems.find(s=>s.id===t.systemId)?.boxes,t.cells.length,t.systemId);
  for(const cell of t.cells)assert.ok(cells.delete(cell),cell);
 }
 assert.equal(cells.size,0);
});
test('Stage 5E: provisional printed statistics and shield capacity remain consistent',()=>{
 const h=federationConstellationPropulsionHull();
 assert.deepEqual([h.serviceYear,h.combatPoints,h.rammingFactor,h.extraPower,h.initiativeBonus],[2285,500,130,0,6]);
 assert.deepEqual(h.defence,{forward:14,aft:14,port:16,starboard:16});
 assert.deepEqual(h.turnCost,[1,2,2,3,4,4,5,6,6,7,7,8]);
 assert.deepEqual(h.turnDelay,h.turnCost);
 assert.equal(h.warpDrive.delay,5);
 assert.deepEqual(federationShieldIndicators(h).map(x=>[x.current,x.max]),[[40,40],[40,40],[40,40],[40,40]]);
});

import {federationConstellationDamageOverlay} from '../shared/federation-constellation-damage-overlay.mjs';
test('Stage 5G: damage and repair update only the intended source cells',()=>{
 const damage={tracks:{warp_1:{marked:8},photon_7:{marked:8}}};
 const marked=federationConstellationDamageOverlay(damage).filter(c=>c.marked);
 assert.equal(marked.length,16);
 assert.equal(marked.filter(c=>c.systemId==='warp_1').length,8);
 assert.equal(marked.filter(c=>c.systemId==='photon_7').length,8);
 assert.ok(marked.filter(c=>c.systemId==='photon_7').every(c=>c.selector.includes('medium-phaser.5:')));
 assert.equal(federationConstellationDamageOverlay({tracks:{warp_1:{marked:2}}}).filter(c=>c.marked).length,2);
 assert.throws(()=>federationConstellationDamageOverlay({tracks:{warp_1:{marked:27}}}),/Invalid damage track/);
});
test('Stage 5G: shield indicators independently reflect depletion and recovery',()=>{
 const hull=federationConstellationPropulsionHull();
 const damage={regenerativeShields:{strength:{forward:0,aft:40,port:12,starboard:27}}};
 const values=Object.fromEntries(federationShieldIndicators(hull,damage).map(v=>[v.face,v.current]));
 assert.deepEqual(values,damage.regenerativeShields.strength);
 damage.regenerativeShields.strength.forward=4;
 assert.equal(federationShieldIndicators(hull,damage).find(v=>v.face==='forward').current,4);
 damage.regenerativeShields.strength.forward=41;
 assert.throws(()=>federationShieldIndicators(hull,damage),/Invalid shield capacity/);
});

test('Stage 6G: permanent catalogue identity and shared presentation assets',async()=>{
 const {getBuiltinShip,listBuiltinShips}=await import('../shared/ship-catalog.mjs');
 const {hullAssets}=await import('../shared/ship-assets.mjs');
 const {showcaseSheet}=await import('../shared/showcase-sheets.mjs');
 const {shipsForRace}=await import('../shared/ship-races.mjs');
 const id='federation-constellation-v4-2e-st',variant='confederation-constellation-v1-2e-st';
 const hull=getBuiltinShip(id);
 assert.equal(hull.combatPoints,500);
 assert.equal(hull.faction,'Confederation');
 assert.equal(hull.selectable,true);
 assert.equal(hull.automaticCombatReady,true);
 assert.equal(shipsForRace(listBuiltinShips(),'confederation').filter(x=>x.id===id).length,1);
 assert.equal(hullAssets(id).modelUrl,hullAssets(variant).modelUrl);
 assert.equal(hullAssets(id).modelUrl,'/models/ships/federation-constellation.glb.gz');
 assert.equal(showcaseSheet({id,label:hull.name}).url,'/images/federation-constellation-v4-schematic.svg');
 assert.equal(readFileSync(new URL('../public/images/federation-constellation-v4-schematic.svg',import.meta.url),'utf8'),source);
 const {gunzipSync}=await import('node:zlib');
 const {createHash}=await import('node:crypto');
 const bytes=readFileSync(new URL('../public/models/ships/federation-constellation.glb.gz',import.meta.url));
 const glb=gunzipSync(bytes);
 assert.equal(glb.toString('ascii',0,4),'glTF');
 assert.equal(glb.readUInt32LE(4),2);
 assert.equal(glb.readUInt32LE(8),glb.length);
 assert.equal(createHash('sha256').update(glb).digest('hex'),'2e770902755f0390edaee699ece294553c4d1ee79842d142d418fcdcfa5753ef');
});

test('Stage 7D: installed weapon loads match the original weapon cards without double counting',async()=>{
 const {federationConstellationPhaserCards,federationConstellationPhotonCard}=await import('../shared/federation-constellation-weapon-profiles.mjs');
 const cards=[...federationConstellationPhaserCards(),federationConstellationPhotonCard()];
 const systems=h.scs.systems.filter(s=>s.kind==='weapon');
 assert.equal(systems.length,10);
 for(const s of systems){
  const n=s.mountNumber;
  const card=cards[n<=4?0:n<=8?2:1];
  assert.equal(s.powerRequired,card.powerRequired);
 }
 assert.equal(systems.reduce((sum,s)=>sum+s.powerRequired,0),32);
 assert.equal(h.scs.systems.reduce((sum,s)=>sum+(s.powerRequired??0),0),103);
 assert.equal(h.extraPower,0);
});

test('Stage 7F: permanent hull initialises in a controlled battle with fleet activation',async()=>{
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {newCondition,projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialiseAdvancedState}=await import('../shared/advanced-ship-state.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const {createBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const id='federation-constellation-v4-2e-st',hull=hullProfile(id);
 assert.equal(hull.selectable,true);
 assert.equal(hull.automaticCombatReady,true);
 assert.equal(hull.serviceYear,2285);
 assert.equal(hull.combatPoints,500);
 assert.equal(hull.weaponMounts.length,10);
 const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 const battle=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
 const ship=battle.ships.find(x=>x.id==='a');
 ship.public_state.libraryId=id;
 ship.private_state.trial=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id)},1);
 const trial=ship.private_state.trial;
 for(const mount of hull.weaponMounts)assert.ok(trial.condition.damage.tracks[mount.id],mount.id);
 assert.equal(hullProfile('confederation-constellation-v1-2e-st').combatPoints,1175);
});

 test('Stage 7G.1: confirmed weapon and EM shield arcs retain clockwise geometry',async()=>{
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const hull=hullProfile('federation-constellation-v4-2e-st');
 const expected=[[210,0],[210,0],[0,150],[0,150],[270,90],[270,90],[90,270],[90,270],[90,270],[90,270],[210,30],[330,150],[150,330],[30,210]];
 const mounts=[...hull.weaponMounts,...hull.emShieldArcs];
 assert.equal(mounts.length,14);
 for(const [i,m] of mounts.entries()){
  const [start,end]=expected[i];
  assert.equal(m.mountNumber,i+1);
  assert.deepEqual(m.arc,{verified:true,start,end,coverageDegrees:(end-start+360)%360,orientation:'ship-relative'});
 }
 assert.ok(hull.weaponMounts.every(m=>m.firingArcVerified));
 });

 test('7G.2 hex overlap and existing incoming aspect select one projection',async()=>{
 const {regenerativeHexFacings,regenerativeFacing,applyRegenerativeFromGeometry}=await import('../shared/regenerative-combat.mjs');
 const {facingDirections}=await import('../shared/weapon-targeting.mjs');
 const target={id:'t',q:0,r:0,facing:0};
 const attacker={id:'a',q:1,r:0};
 const d=facingDirections(attacker,target);
 const eligible=regenerativeHexFacings(attacker,target,d.relative);
 assert.deepEqual(eligible,['forward','starboard']);
 assert.equal(regenerativeFacing(d.relative,null,{incoming:d.direction,hexFacings:eligible}),'starboard');
 const state={regenerativeShields:initialRegenerativeShields(regenerativeConfig(h))};
 const hit=applyRegenerativeFromGeometry({state,hull:h,damage:{damage:15},attacker,target});
 assert.equal(hit.damage.damage,5);
 assert.equal(hit.state.regenerativeShields.strength.starboard,30);
 assert.equal(hit.state.regenerativeShields.strength.forward,40);
 for(let facing=0;facing<6;facing++)for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){
 if(!q&&!r)continue;
 const t={...target,facing},a={...attacker,q,r},direction=facingDirections(a,t);
 const faces=regenerativeHexFacings(a,t,direction.relative);
 assert.ok(faces.length>=1&&faces.length<=2);
 for(const incoming of direction.choices??[direction.direction])assert.ok(faces.includes(regenerativeFacing(direction.relative,null,{incoming,hexFacings:faces})));
 }
 });

test('7G.3A medium phaser executes both printed firing intervals and modes',async()=>{
 const {weaponRecord}=await import('../shared/weapon-catalog.mjs');
 const {rateReadiness}=await import('../shared/weapon-rate-of-fire.mjs');
 const {rollVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 const card=weaponRecord('federation-medium-phaser-bank');
 assert.equal(card.verification.registeredForShipFire,true);
 const history={lastFiredTurn:1,lastActivatedTurn:1};
 assert.equal(rateReadiness({weapon:card,history,turn:2,order:{rateOfFireTurns:2}}).ready,false);
 assert.equal(rateReadiness({weapon:card,history,turn:2,order:{rateOfFireTurns:1}}).ready,true);
 assert.equal(rateReadiness({weapon:card,history,turn:3,order:{rateOfFireTurns:2}}).ready,true);
 for(const mode of ['Standard','Raking']){
 const args={libraryId:'federation-constellation-v4-2e-st',mountId:'phaser_1',range:4,mode};
 const normal=rollVorchanDamage({...args,committedShot:{rateOfFireTurns:2},dice:[5,5,5]});
 const accelerated=rollVorchanDamage({...args,committedShot:{rateOfFireTurns:1},dice:[5]});
 assert.equal(normal.damage,20);assert.equal(accelerated.damage,9);
 assert.equal(Boolean(normal.raking),mode==='Raking');
 }
 assert.equal(card.intercept,-2);assert.equal(card.rangeHexesPerStep,2);
});

test('7G.3B light phaser standard damage and one-turn readiness',async()=>{
 const {weaponRecord}=await import('../shared/weapon-catalog.mjs');
 const {rateReadiness}=await import('../shared/weapon-rate-of-fire.mjs');
 const {rollVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 const card=weaponRecord('federation-light-phaser-bank');
 assert.equal(card.verification.registeredForShipFire,true);
 assert.deepEqual(card.modes,['Standard']);
 assert.equal(card.powerRequired,2);assert.equal(card.intercept,-2);
 assert.deepEqual(card.fireControl,[3,3,3]);assert.equal(card.rangePenaltyPerHex,-1);assert.equal(card.rangeHexesPerStep,1);
 const history={lastFiredTurn:1,lastActivatedTurn:1};
 assert.equal(rateReadiness({weapon:card,history,turn:1}).ready,false);
 assert.equal(rateReadiness({weapon:card,history,turn:2}).ready,true);
 for(const mountId of ['phaser_9','phaser_10']){
 const args={libraryId:'federation-constellation-v4-2e-st',mountId,range:4,mode:'Standard'};
 assert.equal(rollVorchanDamage({...args,dice:[1]}).damage,5);
 assert.equal(rollVorchanDamage({...args,dice:[10]}).damage,14);
 assert.throws(()=>rollVorchanDamage({...args,mode:'Raking',dice:[5]}),/Invalid weapon or range/);
 }
});

test('7G.3D all four Federation photon mounts launch, impact and recharge independently',async()=>{
 const {shipBallisticProfile}=await import('../shared/ballistic-profiles.mjs');
 const {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,ballisticImpact,rollBallisticDamage,ballisticInterception}=await import('../shared/ballistic-weapons.mjs');
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const hull=hullProfile('federation-constellation-v4-2e-st');
 const profile=shipBallisticProfile('federation-photon-torpedo');
 const source={id:'source',owner_id:'p1',q:0,r:0},target={id:'target',owner_id:'p2',q:50,r:0};
 const geometry=()=>({arcAllowed:true,losClear:true,jammed:false});
 const mounts=hull.weaponMounts.filter(m=>m.weaponId===profile.id);
 assert.equal(mounts.length,4);
 for(const mount of mounts){
 const state=newBallisticLauncher({profile});
 const args={state,profile,turn:1,source,mountId:mount.id,orders:[{targetId:target.id,count:1,mode:'normal'}],targets:[target],geometry};
 const launched=commitBallisticLaunch(args);
 const salvo=launched.salvos[0];assert.equal(launched.state.stored,0);
 assert.equal(ballisticImpact(salvo,target,profile).eligible,true);
 assert.equal(ballisticImpact(salvo,{...target,q:51},profile).eligible,false);
 assert.throws(()=>commitBallisticLaunch({...args,targets:[{...target,q:51}]}),/outside launch range/);
 for(const [targetNumber,attackRoll,damage] of [[10,10,10],[15,5,20],[30,1,30]])assert.equal(rollBallisticDamage({salvo,hitIndex:1,targetNumber,attackRoll}).damage,damage);
 const next=updateBallisticPower(launched.state,{profile,turn:2,powered:true});assert.equal(next.stored,0);
 assert.equal(updateBallisticPower(next,{profile,turn:3,powered:true}).stored,1);
 }
 const {weaponRecord}=await import('../shared/weapon-catalog.mjs');
 const {rollVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 for(const mount of hull.weaponMounts.filter(m=>m.weaponId.includes('phaser'))){
 const card=weaponRecord(mount.weaponId);
 const medium=mount.weaponId.includes('medium');
 assert.equal(rollVorchanDamage({libraryId:hull.id,mountId:mount.id,range:1,mode:'Standard',committedShot:{rateOfFireTurns:medium?2:1},dice:medium?[5,5,5]:[5]}).damage,medium?20:9);
 assert.equal(ballisticInterception([{gunId:mount.id,base:card.intercept}]).total,-2);
 }
 assert.equal(shipBallisticProfile('confederation-photon-torpedo').capacity,4);
});

test('7G.7 activated Federation Constellation launches a photon and fires a phaser through automatic battle phases',async()=>{
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {newCondition,projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialiseAdvancedState}=await import('../shared/advanced-ship-state.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const {initialiseBallisticLaunchers}=await import('../shared/ballistic-battle.mjs');
 const {createBattle,executeBattle,battleView}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const id='federation-constellation-v4-2e-st',hull=hullProfile(id);
 const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
 const ship=s.ships.find(x=>x.id==='a');ship.public_state.libraryId=id;
 ship.private_state.trial=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id),ballisticLaunchers:initialiseBallisticLaunchers(hull)},1);
 const send=(p,c)=>{s=executeBattle(s,p,c,()=>1);};
 send('p1',{type:'power'});send('p2',{type:'power'});
 send('p1',{type:'initiative'});send('p2',{type:'initiative'});
 assert.equal(s.phase,'ballistic_launch');
 const tube=battleView(s,'p1').ballisticOptions.find(x=>x.mountId==='photon_5');assert.ok(tube);assert.equal(tube.stored,1);
 send('p1',{type:'ballistic-launch',shipId:'a',orders:[{mountId:'photon_5',salvos:[{targetId:'b',count:1,mode:'normal'}]}]});
 const launchers=s.ships.find(x=>x.id==='a').private_state.trial.ballisticLaunchers;
 assert.equal(launchers.photon_5.stored,0);assert.equal(launchers.photon_6.stored,1);
 for(const p of ['p1','p2'])send(p,{type:'ew',offensive:{[p==='p1'?'b':'a']:6}});
 for(const p of s.moveOrder)send(p,{type:'movement-done'});
 send('p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'phaser_3',gun:1,role:'offensive',mode:'Standard',rateOfFireTurns:1,order:1}]}});
 send('p2',{type:'fire',fire:{shots:[]}});
 if(s.phase==='fire_resolution'&&!s.journal.some(x=>x.type==='ballistic_attacks_rolled'))send('p2',{type:'defence',ballisticAssignments:[]});
 for(let i=0;i<50&&s.ballisticPending;i++){const p=s.ballisticPending;send(p.actorId,{type:'ballistic-choice',attackId:p.attackId,hitIndex:p.hitIndex,value:p.choices[0]});}
 for(let i=0;s.resolution&&i<100;i++){const r=s.resolution,type=r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice';send(r.actorId,{type,stage:r.stage,attackId:r.attack.id,...(type==='combat-choice'?{value:r.candidates[0]}:{})});}
 assert.ok(s.journal.some(x=>x.type==='ballistic_damage_resolved'),JSON.stringify({phase:s.phase,events:s.journal.map(x=>x.type)}));
 assert.ok(s.journal.some(x=>x.type==='weapons_fired'&&x.attacks?.some(a=>a.mountId==='phaser_3')));
});

test('7I.1 Federation source-cell sheets bypass rectangular marker generation without losing damage bindings',async()=>{
 const {scsDamageMarkers}=await import('../shared/scs-markers.mjs');
 const {federationConstellationDamageOverlay}=await import('../shared/federation-constellation-damage-overlay.mjs');
 const damage={tracks:{phaser_1:{marked:2}}};
 for(const id of ['federation-constellation-v4-2e-st','custom-test:federation-constellation'])assert.deepEqual(scsDamageMarkers(damage,id),[]);
 assert.equal(federationConstellationDamageOverlay(damage).filter(x=>x.systemId==='phaser_1'&&x.marked).length,2);
});

test('7I.6 Federation EM shields register on the original four projector tracks',async()=>{
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {advancedSystemConfig,initialiseAdvancedState,advancedDefenceCondition}=await import('../shared/advanced-ship-state.mjs');
 const {defensiveDamage,applyDefensiveCritical}=await import('../shared/advanced-defences.mjs');
 const hull=hullProfile('federation-constellation-v4-2e-st');
 const config=advancedSystemConfig(hull);
 assert.deepEqual(config.shields,Array.from({length:4},(_,i)=>({id:'regen_'+i,strength:4})));
 const systems=hull.scs.systems.filter(s=>s.kind==='regenerative-projector');
 assert.deepEqual(systems.map(s=>[s.arc.start,s.arc.end]),[[330,150],[30,210],[150,330],[210,30]]);
 const trial={advancedSystems:initialiseAdvancedState(hull)};
 const snapshot=()=>advancedDefenceCondition(hull,trial,1).shields;
 assert.deepEqual(snapshot().map(s=>s.strength),[4,4,4,4]);
 assert.equal(defensiveDamage({damage:5,shield:snapshot()[0]}).damage,1);
 assert.equal(advancedDefenceCondition(hull,trial,1,['regen_0']).shields[0].strength,0);
 trial.powerAllocation={turn:1,deactivated:['regen_1'],reactorShutdown:false};
 assert.equal(snapshot()[1].strength,0);
 applyDefensiveCritical(trial.advancedSystems,'regen_2','shield',16);
 assert.equal(snapshot()[2].strength,3);
 applyDefensiveCritical(trial.advancedSystems,'regen_2','shield',20);
 assert.equal(snapshot()[2].absorptionDisabled,true);
});
