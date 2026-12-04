import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COMMAND_WHITE_STAR as command,SCOUT_WHITE_STAR as scout} from '../shared/white-star-variants.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {flyerTrackMarkers} from '../shared/white-star-scs-view.mjs';
import {damageSystemCandidates,vorchanHitToken,initialVorchanDamage,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,resolveShipCritical,projectTrial} from '../shared/ship-condition.mjs';
import {selfRepairBudget,beginSelfRepairTurn,applySelfRepair} from '../shared/self-repair.mjs';
import {criticalTable} from '../shared/rule-tables.mjs';
import {initialiseAdvancedState,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {validateFleet,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {createBattle,battleView,requiredActors,executeBattle} from '../shared/automated-battle.mjs';
import {snapshotRepairTurn} from '../shared/battle-self-repair.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}];
for(const [h,v,boxes,points] of [[command,'command',287,825],[scout,'scout',251,775]]){
 test(h.name+' original source, track geometry, shared model, catalogue and live vector',()=>{
  const source=JSON.parse(readFileSync(new URL('../ship-imports/white-star-'+v+'/ship.json',import.meta.url),'utf8'));
  assert.equal(source.selectable,false);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
  assert.equal(getBuiltinShip(h.id),h);assert.equal(hullProfile(h.id),h);
  assert.equal(h.combatPoints,points);assert.equal(validateShipRecord(h).valid,true);assert.deepEqual(h.scs,source.scs);assert.deepEqual(h.weaponMounts,source.weaponMounts);
  assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),boxes);
  const d=initialVorchanDamage(h.id);for(const sys of h.scs.systems)d.tracks[sys.id].marked=sys.boxes;
  assert.equal(scsDamageMarkers(d,h.id).length,boxes);
  assert.equal(hullModel(h.id).url,'/models/ships/minbari-white-star-textured.glb.gz');
  for(const url of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')]){const svg=readFileSync(new URL('../public'+url,import.meta.url),'utf8');assert.match(svg,/viewBox="0 0 612 792"/);if(url.endsWith('-live.svg'))assert.match(svg,/<text /);}
  const markers=flyerTrackMarkers([{slot:1,craftType:'minbari-combat-flyer',damage:3}],h.scs.combatFlyerTracks);
  assert.equal(markers.length,32);assert.equal(markers.filter(m=>m.marked).length,3);assert.equal(markers.filter(m=>!m.purchased).length,16);
  assert.equal(markers[0].rect[1],v==='command'?730:708);
 });
}
test('source-specific forward pulsar tracks and Command primary self-repair location',()=>{
 assert.deepEqual(damageSystemCandidates('molecular_pulsar','forward',command.id),['pulsar_2','pulsar_3','pulsar_4','pulsar_5']);
 assert.deepEqual(damageSystemCandidates('molecular_pulsar','forward',scout.id),['pulsar_1','pulsar_2']);
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:18,primaryRoll:8,libraryId:command.id}).candidates,['self_repair']);
 let d=initialVorchanDamage(command.id);const hit=applyVorchanStandardVolley({state:d,damage:6,incoming:'forward',locationRoll:18,primaryRoll:8});
 assert.equal(hit.state.tracks.self_repair.marked,1);assert.ok(hit.state.criticalCandidates.includes('self_repair'));
 let t={libraryId:command.id,condition:newCondition(command.id),advancedSystems:initialiseAdvancedState(command)};
 t.condition.damage=hit.state;
 assert.equal(selfRepairBudget(command,t.condition,'self_repair').remaining,50);
 t=resolveShipCritical(t,1,{systemId:'self_repair',kind:'damage',excess:0},18).trial;
 assert.equal(selfRepairBudget(command,t.condition,'self_repair').perTurn,1);assert.equal(criticalTable('self_repair',false,command.id)[1][0],19);
});
test('Scout ELINT and power, source provenance, rare deployment restriction',()=>{
 assert.equal(scout.elint,true);assert.equal(scout.extraPower,0);assert.equal(fixedSystemPower(scout).sensors,5);
 assert.equal(command.elint,false);assert.equal(command.extraPower,-7);assert.equal(fixedSystemPower(command).sensors,3);
 assert.equal(scout.source.classification,'community-supplement');assert.equal(command.source.classification,'official-aog');assert.equal(scout.limitedDeploymentPercent,10);
 assert.throws(()=>fleetDeploymentLimits([{ownerId:'p1',catalogId:command.id},{ownerId:'p1',catalogId:scout.id},{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf'}],players),/Rare variant/);
});
test('actual Command hull restoration lock prevents weapon operation until every box is repaired',()=>{
 let t={libraryId:command.id,condition:newCondition(command.id),advancedSystems:initialiseAdvancedState(command)};
 t.condition.damage.tracks.pulsar_2.marked=8;t.condition=beginSelfRepairTurn(command,t.condition,2);
 t.condition=applySelfRepair(command,t.condition,2,[{repairSystemId:'self_repair',systemId:'pulsar_2',boxes:3}]);t=projectTrial(t,2);
 assert.ok(effectiveCondition(t,2).destroyedSystems.includes('pulsar_2'));
 t.condition=beginSelfRepairTurn(command,t.condition,3);t.condition=applySelfRepair(command,t.condition,3,[{repairSystemId:'self_repair',systemId:'pulsar_2',boxes:3}]);t=projectTrial(t,3);
 assert.ok(t.destroyedSystems.includes('pulsar_2'));
 t.condition=beginSelfRepairTurn(command,t.condition,4);t.condition=applySelfRepair(command,t.condition,4,[{repairSystemId:'self_repair',systemId:'pulsar_2',boxes:2}]);t=projectTrial(t,4);
 assert.ok(!t.destroyedSystems.includes('pulsar_2'));assert.equal(t.condition.selfRepair.spent.self_repair,8);
});
test('both real variants can start a battle from approved fleet selections with their actual repair/ELINT and Flyer capabilities',()=>{
 const entries=validateFleet([{ownerId:'p1',catalogId:command.id,q:4,r:4,facing:1,speed:0,combatFlyers:1,fighterFlights:{}},{ownerId:'p2',catalogId:scout.id,q:10,r:4,facing:4,speed:0,combatFlyers:2,fighterFlights:{}}],players,'standard');
 const rows=entries.map((x,i)=>{const h=getBuiltinShip(x.catalogId);return {id:i?'scout':'command',owner_id:x.ownerId,label:h.name,q:x.q,r:x.r,facing:x.facing,speed:x.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,combatFlyers:x.combatFlyers,fighterFlights:x.fighterFlights}}};});
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'automatic'});
 assert.equal(s.turn,1);assert.equal(s.ships[0].private_state.trial.condition.selfRepair.turn,1);assert.equal(s.ships[1].private_state.trial.condition.selfRepair,undefined);
 assert.equal(s.shuttles.filter(x=>x.carrierId==='command').length,1);assert.equal(s.shuttles.filter(x=>x.carrierId==='scout').length,2);
 // Simulate already-resolved prior-turn damage; run real controller's adjust command.
 const c=s.ships[0].private_state.trial.condition;c.damage.tracks.primary_structure.marked=4;
 s.turn=2;s.phase='power';snapshotRepairTurn(s);
 // This isolated end-turn fixture must initialize the actual power/arming state.
 for(const ship of s.ships){const t=ship.private_state.trial;for(const w of Object.values(t.advancedSystems?.sustained??{}))w.turn=1;}
 s=executeBattle(s,'p1',{type:'power',shipId:'command',deactivated:['jammer']},()=>1);
 s=executeBattle(s,'p2',{type:'power',shipId:'scout'},()=>1);s.phase='adjust';
 assert.deepEqual(requiredActors(s),['p1']);assert.equal(battleView(s,'p2').selfRepairOptions.length,0);
 s=executeBattle(s,'p1',{type:'self-repair',shipId:'command',allocations:[{repairSystemId:'self_repair',systemId:'primary_structure',boxes:3}]},()=>1);
 assert.equal(s.turn,3);assert.equal(s.phase,'power');assert.equal(s.ships[0].private_state.trial.condition.damage.tracks.primary_structure.marked,1);
});
