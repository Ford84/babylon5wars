import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE6_CANDIDATES as c,DAVEROUS_ID,WORTHUS_ID,LEGION_A_ID,LEGION_B_ID,stage6Candidate,worthusSectionHitCandidates,worthusSectionLossSystems} from '../shared/centauri-stage6-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {validateStarbaseLayout,baseBearingSections,basePowerNetwork,baseSensorStrength,baseReactorCritical,rotateStarbase,weightedDamageMarkers,systemDamageCapacity,destroyBaseSection,validateBaseDeployment} from '../shared/starbase-rules.mjs';
import {validateSatelliteDeployment,satellitePivotLimit,applySatellitePivot,refreshSatelliteControl,satelliteReleased,satelliteWeaponsLocked} from '../shared/orbital-satellite.mjs';
import {hasBackupCommand,chooseCommandSystem,currentCommandSystem} from '../shared/command-systems.mjs';
import {validateHangarBays,hangarBayStates} from '../shared/hangar-bays.mjs';
import {initialiseCargoHolds} from '../shared/cargo-rules.mjs';
test('four source candidates retain exact counts, weapon identities, complete charts and conservative registration',()=>{
 assert.deepEqual(c.map(h=>[h.serviceYear,h.combatPoints,h.shipBoxes,h.megaboxes,h.damagePoints,h.shuttleBoxes,h.weaponMounts.length,h.systems.length]),[[2003,850,476,25,701,36,14,32],[2001,2000,750,34,1056,36,28,51],[1966,175,54,0,54,0,4,8],[1966,125,52,0,52,0,3,7]]);
 for(const h of c){assert.equal(h.registrationAllowed,false);assert.equal(h.selectable,false);if(h.id===WORTHUS_ID)assert.ok(!getBuiltinShip(h.id));else assert.equal(getBuiltinShip(h.id)?.selectable,true);assert.equal(h.source.sha256.length,64);
  assert.equal(new Set(h.systems.map(s=>s.sourceGroup)).size,h.systems.length);
  assert.equal(h.systems.filter(s=>s.kind==='sensor').reduce((n,s)=>n+s.iconValue,0),h.sensorStrength);
  for(const chart of Object.values(h.hitCharts))assert.deepEqual(chart.flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i)),Array.from({length:20},(_,i)=>i+1));
  for(const m of h.weaponMounts){assert.ok(weaponRecord(m.weaponId));assert.equal(m.arc.verified,false);assert.ok(m.arc.coverageDegrees>0);}
 }
 assert.deepEqual(c[2].weaponMounts.map(m=>m.weaponId),['tactical-laser','tactical-laser','light-particle-beam','light-particle-beam']);assert.deepEqual(c[3].weaponMounts.map(m=>m.weaponId),['imperial-laser','light-particle-beam','light-particle-beam']);
});
// Test fixture metadata only; real rectangles and polygon vertices are in
// the local archive. The verified booleans here exercise the existing base
// validator, not source acceptance or any change to the hull registry.
function davFixture(){
 const h=stage6Candidate(DAVEROUS_ID),systems=h.systems.map(s=>({...s,damageBoxes:Array.from({length:s.boxes},(_,i)=>({id:s.id+':'+(i+1)}))}));
 const sections=Object.fromEntries(h.physicalSections.map(sec=>[sec,{arcStart:h.sectionArcs[sec].start,arcEnd:h.sectionArcs[sec].end,armour:4}]));
 const hitLocationOverrides=Object.fromEntries(Object.entries(h.hitCharts).map(([sec,chart])=>[sec,Object.fromEntries(chart.filter(r=>r[2]!=='primary').map(r=>[r[2],systems.filter(s=>s.section===sec&&(s.kind===r[2]||s.weaponId===r[2])).map(s=>s.id)]))]));
 const mechanics=[{id:'stationary-platform'},{id:'base-stability-rotation'},{id:'base-section-arcs',printedData:{sections}},{id:'base-reactor-network',printedData:{reactors:systems.filter(s=>s.kind==='reactor').map(s=>s.id)}},{id:'base-megabox-damage',printedData:{megaboxValue:10,megaboxIdsBySystem:Object.fromEntries(systems.filter(s=>s.megaboxes).map(s=>[s.id,s.damageBoxes.slice(0,s.megaboxes).map(b=>b.id)])),physicalBoxes:h.shipBoxes,damagePoints:h.damagePoints}}];
 return {...h,scs:{systems},sourceMechanics:mechanics,hitLocationOverrides,weaponMounts:h.weaponMounts.map(m=>({...m,arc:{...m.arc,verified:true}}))};
}
const damage=h=>({tracks:Object.fromEntries(h.scs.systems.map(s=>[s.id,{marked:0}]))});
test('Daverous fits actual base layout, weighted damage, arc choice, rotation, reactor and sensor rules',()=>{
 const h=davFixture(),d=damage(h);assert.equal(validateStarbaseLayout(h),true);
 assert.equal(systemDamageCapacity(h,h.scs.systems.find(s=>s.id==='forward_structure')),80);
 const markers=weightedDamageMarkers(h,h.scs.systems.find(s=>s.id==='forward_structure'),13);assert.equal(markers.reduce((n,m)=>n+m.markedDamagePoints,0),13);
 assert.deepEqual(baseBearingSections(h,0).sort(),['forward','port','starboard']);
 assert.throws(()=>validateBaseDeployment(h,1,'clockwise'),/speed zero/);
 assert.equal(rotateStarbase(h,{speed:0,facing:5,baseRotation:'clockwise'},1).facing,0);
 assert.equal(baseSensorStrength(h,{}),12);assert.equal(baseSensorStrength(h,{},['sensors_port']),6);
 const power=Object.fromEntries(h.scs.systems.filter(s=>s.kind==='weapon'||s.kind==='sensor').map(s=>[s.id,s.kind==='weapon'?weaponRecord(s.weaponId).powerRequired:s.power]));
 assert.equal(basePowerNetwork({hull:h,systemPower:power,damage:d}).valid,true);
 const hit=baseReactorCritical({hull:h,systemId:'forward_reactor',roll:20,marked:3});assert.equal(hit.damageModifier,1);assert.equal(hit.isolated,true);
 const destroyed=destroyBaseSection(h,d,'forward');assert.equal(destroyed.shipDestroyed,false);assert.equal(destroyed.tracks.forward_structure.marked,80);assert.equal(destroyed.tracks.primary_structure.marked,0);
 const cargo=initialiseCargoHolds({...h,scs:{systems:h.scs.systems.map(s=>({...s,verified:true}))}},d,{cargo_a:20});assert.equal(cargo.cargo_a.units,20);
});
test('Worthus shares one physical system between two adjacent hit charts and loses it only with both sides',()=>{
 const h=stage6Candidate(WORTHUS_ID);assert.equal(h.physicalSections.length,5);assert.equal(h.systems.filter(s=>s.adjacentSections).length,16);
 const sorted=a=>[...a].sort();
 assert.deepEqual(sorted(worthusSectionHitCandidates(h,'forward','imperial-laser')),['weapon_1','weapon_2']);
 assert.deepEqual(sorted(worthusSectionHitCandidates(h,'port','imperial-laser')),['weapon_1','weapon_3']);
 assert.deepEqual(sorted(worthusSectionHitCandidates(h,'forward','hangar')),['hangar_forward_port','hangar_forward_starboard']);
 assert.equal(worthusSectionHitCandidates(h,'port','light-particle-beam').length,6);
 assert.ok(!worthusSectionLossSystems(h,['forward']).includes('weapon_1'));
 assert.ok(worthusSectionLossSystems(h,['forward','port']).includes('weapon_1'));
 assert.ok(worthusSectionLossSystems(h,['forward','port']).includes('hangar_forward_port'));
 assert.ok(!worthusSectionLossSystems(h,['forward','port']).includes('weapon_2'));
 assert.ok(!worthusSectionLossSystems(h,['forward','port']).includes('primary_structure'));
 assert.throws(()=>worthusSectionLossSystems(c[0],['forward']),/exact Worthus/);
 const fixture={...h,scs:{systems:h.systems},hangarRate:25,hangar:{fighters:24,shuttles:4,bays:h.systems.filter(s=>s.kind==='hangar').map(s=>({systemId:s.id,section:s.section,capacity:s.boxes,launchRate:s.iconValue,fighters:s.fighters,shuttles:s.shuttles}))}};
 assert.deepEqual(validateHangarBays(fixture),[]);
 const d=damage(fixture);assert.equal(hasBackupCommand(fixture),true);const t={condition:{damage:d,effects:{}}};
 assert.equal(currentCommandSystem(fixture,chooseCommandSystem(fixture,t,'command_starboard')),'command_starboard');
 assert.equal(hangarBayStates(fixture,t,{destroyedSystems:['hangar_forward_port']}).reduce((n,b)=>n+b.capacity,0),22);
 assert.equal(baseSensorStrength(fixture,t,['sensors_port']),8);
});
test('both Legion variants use actual stationary pivot, towing and control rules in test fixtures',()=>{
 for(const id of [LEGION_A_ID,LEGION_B_ID]){
  const h=stage6Candidate(id),fixture={...h,unmanned:true,scs:{systems:h.systems}};
  assert.throws(()=>validateSatelliteDeployment(fixture,1,'open-space'),/speed zero/);
  assert.doesNotThrow(()=>validateSatelliteDeployment(fixture,0,'planetary'));
  const d=damage(fixture),t={libraryId:id,condition:{damage:d}},ship={id:'o',owner_id:'p1',facing:0,speed:0,private_state:{trial:t}};
  assert.equal(satellitePivotLimit(fixture,t,1),3);d.tracks.pivot_thruster.marked=3;assert.equal(satellitePivotLimit(fixture,t,1),1);
  assert.throws(()=>applySatellitePivot(fixture,ship,1,2),/Illegal satellite/);
  assert.equal(applySatellitePivot(fixture,ship,1,1).fireModifier,-1);assert.equal(satellitePivotLimit(fixture,t,1),0);
  t.osatTowed=true;assert.equal(satelliteWeaponsLocked(t,2),true);satelliteReleased(ship,2);assert.equal(satelliteWeaponsLocked(t,3),true);assert.equal(satelliteWeaponsLocked(t,4),false);
  const state={turn:4,phase:'power',ships:[ship],journal:[]};refreshSatelliteControl(state,x=>x===id?fixture:null,()=>({shipDestroyed:false,destroyedSystems:[]}));
  assert.equal(t.osatControlLost,true);assert.equal(state.journal[0].type,'satellite_deactivated');
 }
});
