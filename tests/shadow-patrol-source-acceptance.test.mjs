import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {setClientBattleHulls,hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {initialVorchanDamage,vorchanHitToken,applyVorchanStandardVolley,applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {newCondition,projectTrial,effectiveCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {phaseAvailability,startFullPhase,startHalfPhase,finishPhase} from '../shared/shadow-phasing.mjs';
import {shadowStage1Issues,assignBioDirections,bioDirectionGroups} from '../shared/shadow-stage1.mjs';
import {dimensionalHullAdmission} from '../shared/first-one-release-policy.mjs';
import {calculateReactorBudget} from '../shared/advanced-ship-state.mjs';
const source=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/source-layout-review.json',import.meta.url)));
const id='custom-test:'+source.id;
const hull={...source,id,weapons:[shipWeapon('light-molecular-slicer-beam',1)]};
function scoped(fn){setClientBattleHulls([hull]);try{return fn()}finally{setClientBattleHulls([])}}
const trial=()=>({libraryId:id,condition:newCondition(id),jump:{readyTurn:1},powerAllocation:{turn:1,deactivated:[]},weaponReadiness:{slicer:{1:{lastFiredTurn:-2,lastActivatedTurn:-1}}},movement:{turn:1,engineThrustSpent:0,state:{started:false},thrusterLedger:{}}});
test('printed Patrol Cruiser, physical coordinates, canonical chart and admission',()=>scoped(()=>{
 assert.equal(hullProfile(source.id)?.selectable,true);assert.equal(hullProfile(id),hull);assert.equal(hull.selectable,false);
 const cells=hull.scs.systems.flatMap(s=>s.damageBoxes);assert.equal(cells.length,180);assert.equal(new Set(cells.map(c=>JSON.stringify(c.rect))).size,180);
 for(const c of cells)assert.ok(Math.abs(c.rect[2]-c.rect[0]-6.75)<.002&&Math.abs(c.rect[3]-c.rect[1]-6.75)<.002);
 for(const side of ['port','starboard'])assert.equal(hull.shadowEquipment.segments.filter(t=>t.side===side).reduce((n,t)=>n+t.capacity,0),80);
 assert.deepEqual(shadowStage1Issues(hull),[]);
 assert.equal(vorchanHitToken({libraryId:id,incoming:'port',locationRoll:19}).choiceType,'shadowReroll');
 assert.deepEqual(vorchanHitToken({libraryId:id,incoming:'aft',locationRoll:20,shadowReroll:19}).candidates,['pilot']);
 assert.equal(dimensionalHullAdmission(hull).allowed,false);
}));
test('source Patrol Cruiser real damage port absorbs after armour, Flash overflow and pilot pain persist',()=>scoped(()=>{
 const state=initialVorchanDamage(id),args={state,turn:1,attackerId:'vorlon',incoming:'port',locationRoll:1,damage:14,weaponOrigin:'first-one'};
 const pending=applyVorchanStandardVolley(args);assert.equal(pending.netDamage,8);assert.ok(pending.choices.includes('segment:port_tendril_1'));
 const hit=applyVorchanStandardVolley({...args,diffuserJournal:['segment:port_tendril_1']});assert.equal(hit.state.tracks.primary_structure.marked,0);assert.equal(hit.state.specialist.diffusers.segments[0].stored,8);
 const flash=applyFlashSystem({state:hit.state,turn:1,attackerId:'vorlon',incoming:'port',systemId:'primary_structure',damage:16,weaponOrigin:'first-one',diffuserJournal:['segment:port_tendril_1']});assert.equal(flash.remaining,8);assert.equal(flash.state.tracks.primary_structure.marked,0);
 const pilot=applyVorchanStandardVolley({...args,damage:8,locationRoll:19,shadowReroll:20,diffuserJournal:['damage']});assert.equal(pilot.state.specialist.pilot.wounds,2);
}));
test('real Bio-Drives have 15 aggregate free thrust; N/A blocks purchase; half phasing reserves six',()=>scoped(()=>{
 const t=trial(),c=effectiveCondition(t,1);assert.equal(c.freeThrust,15);
 assert.throws(()=>calculateReactorBudget({hull,purchasedThrust:1}),/N\/A/);
 assert.deepEqual(bioDirectionGroups(assignBioDirections({ratings:c.thrusterRatings,allocation:{bio_1:2},requested:{bio_1:'aft'}})).aft,['bio_1']);
 const half=startHalfPhase(hull,t,1,['bio_1','bio_2'],c.thrusterRatings,c.freeThrust);
 assert.equal(effectiveCondition(half,1).freeThrust,9);assert.equal(effectiveCondition(half,1).fireModifier,-10);
 assert.equal(finishPhase(hull,half,1,{insideSolid:true}).destroyed,true);
}));
test('full phasing uses canonical diffuser condition and a penetrating drive hit is fatal',()=>scoped(()=>{
 const t=trial();assert.equal(phaseAvailability(hull,t,1).ready,true);
 const blocked=trial();blocked.condition.damage.specialist.diffusers.segments[0].destroyed=true;assert.equal(phaseAvailability(hull,blocked,1).ready,false);assert.equal(phaseAvailability(hull,blocked,1,{mode:'half'}).ready,true);
 const out=startFullPhase(hull,t,1,'out');assert.ok(out.powerAllocation.deactivated.includes('slicer'));
 const hit=applyVorchanStandardVolley({state:out.condition.damage,turn:1,attackerId:'vorlon',incoming:'port',locationRoll:18,damage:7,weaponOrigin:'first-one',diffuserJournal:['damage']});assert.equal(hit.state.shipDestroyed,true);
}));

import {beginSelfRepairTurn,selfRepairOptions,applySelfRepair} from '../shared/self-repair.mjs';
import {restoreCompletedCriticals} from '../shared/critical-repair.mjs';
import {diffuserOptions,dischargeDiffuser} from '../shared/shadow-equipment.mjs';
test('source Patrol repair restores diffuser rating criticals but never destroyed tendrils or pilot pain',()=>scoped(()=>{
 let t=trial();t.condition.damage.tracks.diffuser_port.marked=1;t=projectTrial(t,1);
 const result=resolveShipCritical(t,1,{systemId:'diffuser_port',kind:'damage',excess:0},20,null,['port_tendril_1']);
 t=result.trial;assert.equal(t.condition.repairCriticals?.length,1);const hit=t.condition.repairCriticals[0];
 const diff=()=>t.condition.damage.specialist.diffusers;
 assert.equal(diff().systems[0].dischargeRate,8);assert.equal(diff().segments[1].capacity,18);assert.equal(diff().segments[0].destroyed,true);
 const pain=structuredClone(t.condition.damage.specialist.pilot);
 t.condition=beginSelfRepairTurn(hull,t.condition,1);assert.equal(selfRepairOptions(hull,t.condition,1)[0].criticals.length,0);
 t.condition=beginSelfRepairTurn(hull,t.condition,2);
 t=projectTrial(restoreCompletedCriticals(t,{...structuredClone(t),condition:applySelfRepair(hull,t.condition,2,[{repairSystemId:'self_repair',criticalId:hit.id,points:1}])}),2);
 assert.equal(diff().systems[0].dischargeRate,10);assert.equal(diff().segments[1].capacity,20);assert.equal(diff().segments[0].destroyed,true);assert.deepEqual(t.condition.damage.specialist.pilot,pain);
 assert.equal(phaseAvailability(hull,t,2).ready,false);
}));
test('source Patrol destroyed diffuser cannot absorb or discharge until entirely restored',()=>scoped(()=>{
 let t=trial();t.condition.damage.tracks.diffuser_port.marked=17;t=projectTrial(t,1);
 t.condition=beginSelfRepairTurn(hull,t.condition,2);t.condition=applySelfRepair(hull,t.condition,2,[{repairSystemId:'self_repair',systemId:'diffuser_port',boxes:3}]);t=projectTrial(t,2);
 const d=t.condition.damage.specialist.diffusers;assert.equal(d.systems[0].marked,14);assert.equal(d.systems[0].repairLocked,true);
 assert.deepEqual(diffuserOptions(d,{turn:2,attackerId:'enemy',side:'port'}),[]);
 assert.throws(()=>dischargeDiffuser(d,{turn:2,systemId:'diffuser_port',orders:[]}));
 for(let turn=3;turn<=7;turn++){t.condition=beginSelfRepairTurn(hull,t.condition,turn);const n=Math.min(3,t.condition.damage.tracks.diffuser_port.marked);t.condition=applySelfRepair(hull,t.condition,turn,[{repairSystemId:'self_repair',systemId:'diffuser_port',boxes:n}]);t=projectTrial(t,turn);}
 assert.equal(t.condition.damage.tracks.diffuser_port.marked,0);assert.equal(t.condition.damage.specialist.diffusers.systems[0].repairLocked,undefined);
 assert.equal(diffuserOptions(t.condition.damage.specialist.diffusers,{turn:7,attackerId:'enemy',side:'port'}).length,6);
}));

import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {reviewedShadowPatrolProfile} from '../shared/shadow-patrol-profile.mjs';
const draft=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa/source-import-draft.json',import.meta.url)));
const existing=HULL_PROFILES.filter(h=>h.id!==draft.id);
test('source Patrol import accepts the printed N/A efficiency and canonical equipment for ordinary source review',()=>{
 assert.deepEqual(validateShipSchema(draft).issues,[]);
 assert.equal(reviewedShadowPatrolProfile(draft),true);
 const report=shipCapabilityReport(draft,{existing:HULL_PROFILES});
 for(const path of ['faction','engineEfficiency','scs.systems.engine','scs.systems.command','jumpDelay','serviceYear','shadowPatrolProfile','ship.shadow','ship.shadowEquipment'])assert.ok(!report.activation.blockers.some(x=>x.path===path),JSON.stringify(report.activation.blockers));
 assert.deepEqual(report.activation.blockers,[]);
 assert.equal(needsDevelopment(draft,{existing}),false);
 const prepared=prepareShip(draft,existing);assert.equal(prepared.selectable,false);assert.equal(prepared.automaticCombatReady,false);assert.equal(prepared.weapons[0].technologyOrigin,'first-one');
 assert.throws(()=>prepareShip(draft,HULL_PROFILES),/Duplicate ship ID/);
});
test('source Patrol importer cannot silently approve another hull or inconsistent diffuser state',()=>{
 const fake={...draft,id:'shadow-new-cruiser-v1-2e-wa'};
 assert.equal(validateShipSchema(fake).valid,false);
 assert.equal(reviewedShadowPatrolProfile(fake),false);
 const damaged=structuredClone(draft);damaged.shadowEquipment.segments[0].capacity++;
 assert.equal(reviewedShadowPatrolProfile(damaged),false);
 assert.ok(shipCapabilityReport(damaged,{existing:HULL_PROFILES}).activation.blockers.some(x=>x.path==='shadowPatrolProfile'));
});

import {rebuildPatrolArtwork} from '../scripts/restore-shadow-patrol-artwork.mjs';
import {shadowTendrilMarkers} from '../shared/scs-markers.mjs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {validateFleet,defaultFleetPosition,fleetTotals} from '../shared/fleet-setup.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {slicerCharge} from '../shared/shadow-slicer.mjs';
test('Patrol source artwork is reproducible using all six pinned actual project typefaces',()=>{
 const report=rebuildPatrolArtwork({check:true});
 assert.equal(report.sourceTextElements,121);assert.equal(report.uniqueOutlinedGlyphs,154);
 assert.equal(Object.values(report.characterCounts).reduce((a,b)=>a+b,0),1482);
});
test('Patrol live tendril records follow canonical energy and permanent segment loss without exposing absent state',()=>scoped(()=>{
 const d=newCondition(id).damage;assert.equal(shadowTendrilMarkers(hull,null).length,0);
 assert.equal(shadowTendrilMarkers(hull,d).length,12);
 d.specialist.diffusers.segments[0].stored=8;d.specialist.diffusers.segments[1].capacity=18;d.specialist.diffusers.segments[2].destroyed=true;
 const m=shadowTendrilMarkers(hull,d);assert.deepEqual(m[0].rect,source.shadowEquipment.segments[0].recordRect);assert.equal(m[0].stored,8);assert.equal(m[1].capacity,18);assert.equal(m[2].destroyed,true);
 assert.equal(shadowTendrilMarkers(hull,{}).length,0);
}));
test('prepared Patrol Cruiser reuses the exact registered Cruiser textured asset',()=>{
 const model=hullModel(draft.id).url,bytes=readFileSync(new URL('../public'+model,import.meta.url));
 assert.equal(model,'/models/ships/shadow-cruiser.glb.gz');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'2d4378780b3357f73a9848ebbea4a66a5d477f30e18c888279e8427f20b608d3');
 const raw=gunzipSync(bytes);assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(8),raw.length);
 const gltf=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));assert.ok(gltf.meshes?.length>0);assert.ok(gltf.images?.length>0&&gltf.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri));
});
test('registered Patrol uses real fleet validation, normal battle initialisation and one complete turn without a test override',()=>{
 const candidate=hullProfile(draft.id);assert.equal(candidate?.selectable,true);assert.equal(candidate?.automaticCombatReady,true);assert.equal(candidate.weapons[0].technologyOrigin,'first-one');
 {
  const members=[{user_id:'p1'},{user_id:'p2'}],entries=members.map((p,i)=>({ownerId:p.user_id,catalogId:i?VORCHAN_LIBRARY_RECORD.id:draft.id,fighterFlights:{},...defaultFleetPosition(i,0,'standard','free')}));
  assert.equal(validateFleet(entries,members,'standard','free').length,2);assert.equal(fleetTotals(entries,members)[0].points,950);
  const row=(shipId,p,libraryId,q,r,facing,rev)=>({id:shipId,owner_id:p,label:shipId,q,r,facing,private_state:{trial:{...newVorchanTrialState(shipId,p,q,r,facing),libraryId,shipDataRevision:rev}}});
  let battle=createBattle([row('patrol','p1',draft.id,3,10,0,draft.dataRevision),row('vorchan','p2',VORCHAN_LIBRARY_RECORD.id,7,7,3,VORCHAN_LIBRARY_RECORD.dataRevision)],members,'standard',{operations:true});
  const get=()=>battle.ships.find(s=>s.id==='patrol').private_state.trial;
  assert.equal(effectiveCondition(get(),1).freeThrust,15);assert.equal(get().condition.damage.specialist.diffusers.segments.length,12);
  // The shared variable-rate contract requires a selected interval. The light
  // slicer must spend from its actual accumulated charge, initially three turns.
  assert.equal(slicerCharge(get().weaponReadiness.slicer[1],1),3);
  const unselected=weaponReadiness({trial:get(),mountId:'slicer',turn:1});
  assert.equal(unselected.ready,false);
  assert.deepEqual(unselected.reasons,['Choose a charge interval / rate of fire']);
  const armed=weaponReadiness({trial:get(),mountId:'slicer',turn:1,mode:'Raking',rateOfFireTurns:3});
  assert.equal(armed.ready,true,JSON.stringify(armed.reasons));
  assert.equal(armed.rateOfFireTurns,3);
  assert.throws(()=>executeBattle(battle,'p1',{type:'power',purchasedThrust:1}),/N\/A|cannot purchase thrust/);
  battle=executeBattle(battle,'p1',{type:'power'});battle=executeBattle(battle,'p2',{type:'power'});
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'initiative'},()=>p==='p1'?1:9);
  while(battle.phase==='ew_commit')battle=executeBattle(battle,requiredActors(battle)[0],{type:'ew'});
  while(battle.phase==='jump_formation')battle=executeBattle(battle,requiredActors(battle)[0],{type:'jump',open:false});
  while(battle.phase==='movement')battle=executeBattle(battle,requiredActors(battle)[0],{type:'movement-done'});
  for(const p of ['p1','p2'])battle=executeBattle(battle,p,{type:'fire',fire:{shots:[]}});
  while(battle.phase==='hangar')battle=executeBattle(battle,requiredActors(battle)[0],{type:'hangar'});
  assert.equal(battle.turn,2);assert.equal(effectiveCondition(get(),2).freeThrust,15);
  battle=JSON.parse(JSON.stringify(battle));assert.equal(get().condition.damage.specialist.diffusers.segments.length,12);
 }
 assert.equal(hullProfile(draft.id),candidate);
});

import {needsDevelopment} from '../scripts/ship-development.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
test('accepted Patrol still cannot activate without standard source-review receipt',()=>{
 const prepared=prepareShip(draft,existing);
 const requested={...prepared,selectable:true,automaticCombatReady:true};
 assert.ok(shadowStage1Issues(requested).length>0);assert.equal(gateImportedActivation(requested).automaticCombatReady,false);
});

import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
test('ordinary importer output activates only the exact source-reviewed Patrol with the correct assets and weapon origin',async()=>{
 const registered=hullProfile(draft.id),record=IMPORTED_SHIP_SOURCES.find(h=>h.id===draft.id);
 assert.ok(registered?.selectable&&registered.automaticCombatReady);assert.equal(record.activationEvidence.approvalMode,'source-reviewed');
 assert.equal(registered.weapons[0].technologyOrigin,'first-one');assert.deepEqual(shadowStage1Issues(registered),[]);
 assert.equal(validateShipRecord(registered).valid,true);assert.deepEqual(await verifyActivation(record),[]);
 assert.equal(dimensionalHullAdmission(registered).allowed,false);
 const model=hullModel(draft.id);assert.equal(model.url,'/models/ships/shadow-cruiser.glb.gz');assert.equal(model.mapSize,14);assert.equal(model.previewSize,28);assert.equal(model.visualSizeSource,'approved-shadow');
 for(const name of [draft.id+'-live.svg',draft.id+'-v1-schematic.svg'])assert.deepEqual(readFileSync(new URL('../public/images/'+name,import.meta.url)),readFileSync(new URL('../ship-imports-pending/'+draft.id+'/'+name,import.meta.url)));
});
