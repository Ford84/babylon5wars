import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBattleCruiserCandidate,BATTLE_CRUISER_SOURCE_ID as id,BATTLE_CRUISER_PDF_SHA as sha} from '../shared/shadow-battle-cruiser-profile.mjs';
import {reviewedShadowCapitalProfile,shadowCapitalProfileIssues} from '../shared/shadow-capital-profile.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {validCompositeArc} from '../shared/hex-lane-arcs.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
import {newSpecialistDamage} from '../shared/specialist-combat-state.mjs';
import {primordialUpgradeQuote,primordialPilotProtection,shadowPain,hasPrimordialShadow,diffuserIncreaseQuote,additionalTendrilQuote,reviewedShadowDeploymentHull} from '../shared/shadow-primordial.mjs';
import {fighterBombPurchaseCount} from '../shared/shadow-fighter-bomb-carrier.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {slicerProfile,allocateSlicerPool} from '../shared/shadow-stage6-weapons.mjs';
import {normaliseFullSlicerOrders} from '../shared/shadow-slicer.mjs';
import {battleCruiserArtwork} from '../scripts/restore-shadow-battle-cruiser-artwork.mjs';
const h=buildBattleCruiserCandidate(),systems=h.scs.systems;
test('exact native source and 408 unique physical cells, 28 tendrils and six independent diffusers',()=>{
 assert.equal(h.id,id);assert.equal(h.source.sha256,sha);assert.equal(h.combatPoints,4925);assert.equal(h.initiativeBonus,3);assert.equal(h.sensorStrength,14);assert.equal(h.selectable,false);
 const cells=systems.flatMap(s=>s.damageBoxes.map(b=>b.rect));assert.equal(cells.length,408);assert.equal(new Set(cells.map(r=>r.join(','))).size,408);assert.equal(systems.length,28);
 assert.equal(systems.filter(s=>s.kind==='thruster').reduce((n,s)=>n+s.iconValue,0),27);assert.equal(systems.find(s=>s.kind==='structure').boxes,84);assert.equal(systems.find(s=>s.kind==='pilot').boxes,24);
 assert.deepEqual(systems.filter(s=>s.kind==='self-repair').map(s=>[s.boxes,s.repairRate]),[[3,2],[3,2],[6,4],[6,4]]);
 assert.equal(h.shadowEquipment.diffusers.length,6);assert.equal(h.shadowEquipment.segments.length,28);
 for(const side of ['port','starboard'])assert.equal(h.shadowEquipment.segments.filter(s=>s.side===side).reduce((n,s)=>n+s.capacity,0),285);
 assert.equal(reviewedShadowCapitalProfile(h),true);const forged=structuredClone(h);forged.scs.systems[0].boxes--;assert.ok(shadowCapitalProfileIssues(forged).length);
 assert.equal(validateShipSchema(h).valid,true,JSON.stringify(validateShipSchema(h).issues));const report=shipCapabilityReport(h);assert.deepEqual(report.activation.blockers,[],JSON.stringify(report.activation.blockers));
});
test('Heavy Slicer forward and aft sectors share one mount, side lanes remain closed',()=>{
 const arc=h.weaponMounts[0].arc;assert.ok(validCompositeArc(arc));assert.equal(h.weaponMounts[0].weaponId,'heavy-molecular-slicer-beam');
 for(let facing=0;facing<6;facing++){const shooter={q:10,r:10,facing};for(let d=0;d<6;d++){const target=advanceHex(shooter,(facing+d)%6);assert.equal(physicalMountArc({shooter,target,arc}).allowed,[0,1,3,5].includes(d),facing+':'+d);}}
 const shooter={q:10,r:10,facing:1},target={q:10,r:10};assert.equal(physicalMountArc({shooter,target,arc}).requiresChoice,true);
 for(const bad of [{...arc,additionalSectors:[]},{...arc,additionalSectors:[{...arc.additionalSectors[0],coverageDegrees:360}]},{...arc,additionalSectors:[{verified:true,start:0,end:120,coverageDegrees:120}]}]){assert.equal(validCompositeArc(bad),false);assert.equal(physicalMountArc({shooter,target:advanceHex(shooter,1),arc:bad}).allowed,false);}
});
test('Primordial benefits already included; capacity, pain, protection and enhancement quotes',()=>{
 assert.equal(hasPrimordialShadow(h),true);assert.throws(()=>primordialUpgradeQuote(h));assert.equal(reviewedShadowDeploymentHull(h).limitedDeploymentPercent,33);assert.deepEqual(fighterBombPurchaseCount(h,24),{count:24,points:3600});assert.throws(()=>fighterBombPurchaseCount(h,25));
 const d=newSpecialistDamage(h);assert.equal(d.specialist.pilot.boxes,24);assert.equal(d.specialist.diffusers.systems.length,6);assert.equal(shadowPain(h,19,0),0);assert.equal(shadowPain(h,19,1),1);
 const protection=primordialPilotProtection(h,{}, {kind:'pilot'},4);assert.equal(protection.ignored,1);assert.equal(primordialPilotProtection(h,protection,{kind:'pilot'},4).ignored,0);
 assert.equal(diffuserIncreaseQuote(h,{portId:'diffuser_port_middle',starboardId:'diffuser_starboard_middle',increase:3}).points,(21+22+23)*5);assert.equal(additionalTendrilQuote(h,{portId:'diffuser_port_forward',starboardId:'diffuser_starboard_forward',capacity:10}).points,50);
});
test('heavy source card charge modes and exact shared pool',()=>{
 const w=WEAPON_CATALOG['heavy-molecular-slicer-beam'];assert.equal(w.powerRequired,16);assert.equal(w.technologyOrigin,'first-one');assert.equal(w.verification.registeredForShipFire,false);assert.equal(w.behaviour.armourMode,'ignore');assert.equal(w.behaviour.interceptable,false);
 assert.deepEqual([1,2,3].map(t=>{const p=slicerProfile(w,t);return [p.dice,p.constant,p.modes,p.piercingStandard]}),[[8,12,['Raking','Piercing'],false],[16,24,['Raking','Piercing'],false],[24,36,['Piercing'],true]]);
 const order={role:'offensive',mode:'Raking',order:1,rateOfFireTurns:2,slicerDice:16,slicerConstant:24};assert.equal(normaliseFullSlicerOrders(w.id,[order],{lastFiredTurn:1,lastActivatedTurn:1},4)[0].chargeTurns,2);
 const segments=allocateSlicerPool({weapon:w,charge:3,segments:[{role:'defensive',order:1,dice:4,constant:6},{role:'offensive',order:2,dice:20,constant:30,mode:'Piercing'}]});assert.equal(segments[0].intercept,-10);assert.equal(segments[1].piercingStandard,true);assert.throws(()=>allocateSlicerPool({weapon:w,charge:3,segments:[{role:'offensive',order:1,dice:24,constant:36,mode:'Raking'}]}));
});
test('exact original glyph positions reconstructed using all six verified font files',()=>{
 const a=battleCruiserArtwork();assert.equal(a.report.sourceTextElements,192);assert.equal(Object.values(a.report.characterCounts).reduce((n,x)=>n+x,0),2088);assert.equal(a.report.fontCounts['City Medium Italic'],8);assert.ok(a.live.includes('font-family="City Medium Italic"'));assert.ok(a.schematic.includes('data-scs-outlined-text="true"'));assert.ok(!a.live.includes('&#xfffd;'));
});

import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {simulateBattle} from '../scripts/ai-battle-simulation.mjs';
test('registered native Battle Cruiser activation and production-policy full carrier battle',async()=>{
 const source=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);assert.ok(source?.selectable&&source.automaticCombatReady);assert.deepEqual(await verifyActivation(source),[]);
 for(const seed of [1,42,87]){const r=simulateBattle('shadow-battle-cruiser',{seed});assert.equal(r.error,null,JSON.stringify(r));assert.equal(r.stop,'finished');assert.equal(r.sides.red.shadowBombLaunches,24);assert.ok(r.sides.red.shots>0);assert.deepEqual(r.offBoardLive,[]);}
});
