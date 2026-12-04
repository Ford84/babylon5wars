import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SECUNDUS,SECUNDUS_ID as id} from '../shared/secundus.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {hullModel,hullAssets,modelYawCorrection,SHOWCASE_MODELS} from '../shared/ship-assets.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {hullProfile,hullThrusters} from '../shared/hull-registry.mjs';
import {damageSystemCandidates,vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,resolveShipCritical,criticalChecksForShip} from '../shared/ship-condition.mjs';
import {fleetEntryPoints,validateFleet,fleetDeploymentLimits,defaultFleetPosition} from '../shared/fleet-setup.mjs';
import {carrierSmallCraftMarkers,scsDamageMarkers} from '../shared/scs-markers.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD} from '../shared/vorchan-trial-library.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {hangarOptions,applyHangar,newShuttleMovement,moveShuttle} from '../shared/vorchan-operations.mjs';
import {prepareShipPower,advancedSystemConfig} from '../shared/advanced-ship-state.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}];
const row=(shipId,owner,libraryId,q,r,facing,count=0)=>({id:shipId,owner_id:owner,label:shipId,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(shipId,owner,q,r,facing),libraryId,shipDataRevision:getBuiltinShip(libraryId).dataRevision,combatFlyers:count}}});
const battle=()=>createBattle([row('sec','p1',id,3,10,0,12),row('enemy','p2',VORCHAN_LIBRARY_RECORD.id,7,7,3)],members,'standard',{operations:true});
test('Secundus registered separately, shares exact Primus model configuration and yaw',()=>{
 assert.equal(hullProfile(id),SECUNDUS);assert.equal(getBuiltinShip(id),SECUNDUS);assert.equal(SECUNDUS.selectable,true);assert.equal(SECUNDUS.automaticCombatReady,true);
 assert.equal(hullModel(id).url,hullModel(PRIMUS.id).url);assert.deepEqual(SECUNDUS.modelConfig,PRIMUS.modelConfig);assert.equal(modelYawCorrection(hullModel(id)),Math.PI);
 assert.ok(SHOWCASE_MODELS.some(m=>m.id===id));assert.notEqual(hullAssets(id).scsImage,hullAssets(PRIMUS.id).scsImage);
 const svg=readFileSync(new URL('../public/images/secundus-v2-schematic.svg',import.meta.url),'utf8');assert.ok(svg.includes('viewBox="0 0 612 792"'));
 assert.equal(listBuiltinShips().find(s=>s.id===id).assaultShuttleComplement.capacity,12);
 const check=validateShipRecord(SECUNDUS);assert.equal(check.valid,true,JSON.stringify(check.issues));assert.equal(check.damageBoxCount,499);assert.equal(check.systemCount,29);assert.equal(check.mountCount,8);
 const all=[...SECUNDUS.scs.systems.flatMap(s=>s.damageBoxes),...Object.values(SECUNDUS.smallCraftDamageTracks).flat(2)];assert.equal(all.length,627);assert.equal(new Set(all.map(b=>b.rect.join(','))).size,627);
 assert.ok(svg.includes('id="font_1_39"'),'Original outlined typography must be preserved');
 for(const name of ['City Medium','Engravers Gothic BT','Badloc ICG','Omni Black','OCR-A BT'])assert.ok(svg.includes('data-scs-font="'+name+'"'),'Missing correct SCS typeface: '+name);
 assert.equal((svg.match(/data-scs-font="/g)||[]).length,145);
 assert.equal((svg.match(/<use data-text=/g)||[]).length,1903);
 for(const b of all)assert.ok(svg.includes('<path id="'+b.id+'" transform="matrix(1,0,0,-1,0,793)"'),'Original vector damage path missing: '+b.id);
 assert.equal(hullThrusters(id).forward_port_thrust,3);assert.equal(hullThrusters(id).forward_starboard_thrust,3);
});
test('All printed hit locations route to physical Secundus systems',()=>{
 assert.deepEqual(damageSystemCandidates('heavy_array','forward',id),['heavy_1','heavy_2','heavy_3','heavy_4']);
 assert.deepEqual(damageSystemCandidates('tractor','port',id),['tractor_9']);assert.deepEqual(damageSystemCandidates('tractor','starboard',id),['tractor_10']);
 assert.deepEqual(damageSystemCandidates('twin_array','port',id),['twin_5','twin_6']);assert.deepEqual(damageSystemCandidates('twin_array','starboard',id),['twin_7','twin_8']);
 for(const dir of ['forward','port','starboard','aft'])for(let roll=1;roll<=20;roll++)for(let primaryRoll=1;primaryRoll<=20;primaryRoll++){
  const hit=vorchanHitToken({incoming:dir,locationRoll:roll,primaryRoll,libraryId:id});assert.ok(hit.candidates?.length,dir+' '+roll+' '+primaryRoll);
 }
 const damage=newCondition(id).damage;damage.tracks.heavy_1.marked=3;assert.equal(scsDamageMarkers(damage,id).length,3);
});
test('Fleet points, standalone rare variant, and full individual complement',()=>{
 const entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:i?PRIMUS.id:id,fighterFlights:{},...(i?{}:{combatFlyers:12}),...defaultFleetPosition(i,0,'standard','free')}));
 assert.equal(validateFleet(entries,members,'standard','free').length,2);assert.equal(fleetEntryPoints(entries[0]),1335);assert.throws(()=>fleetDeploymentLimits([...entries,{...entries[0]}],members),/Rare variant/);
 const s=battle(),carrier=s.ships[0],craft=s.shuttles.filter(x=>x.carrierId===carrier.id),larisi=craft.filter(x=>x.craftType==='centauri-larisi-assault-shuttle');
 assert.equal(craft.length,14);assert.equal(larisi.length,12);assert.equal(carrier.public_state.combatPoints,1335);
 assert.equal(hangarOptions(s,carrier).capacity,14);assert.equal(hangarOptions(s,carrier).rate,6);
 assert.throws(()=>applyHangar(s,carrier,{launch:larisi.slice(0,7).map(x=>x.id)}));
 applyHangar(s,carrier,{launch:larisi.slice(0,6).map(x=>x.id)});assert.equal(larisi.filter(x=>x.status==='deployed').length,6);assert.equal(larisi.filter(x=>x.status==='aboard').length,6);
 newShuttleMovement(larisi[0],2);assert.throws(()=>moveShuttle(larisi[0],{type:'speed',change:9}));assert.equal(moveShuttle(larisi[0],{type:'speed',change:8}).speed,8);
 larisi[0].damage=4;const marks=carrierSmallCraftMarkers(SECUNDUS,'sec',craft);assert.equal(marks.length,128);assert.equal(marks.filter(x=>x.marked).length,4);assert.equal(marks.filter(x=>!x.purchased).length,0);
});
test('Power and Heavy Array readiness use authoritative registered hull',()=>{
 const s=battle(),trial=s.ships[0].private_state.trial;
 assert.equal(effectiveCondition(trial,1).freeThrust,10);assert.deepEqual(advancedSystemConfig(SECUNDUS).tractors,['tractor_9','tractor_10']);
 const power=prepareShipPower({hull:SECUNDUS,trial,turn:1,tractorReserve:{tractor_9:2,tractor_10:2},purchasedThrust:1});assert.equal(power.budget.unusedPower,0);
 assert.throws(()=>prepareShipPower({hull:SECUNDUS,trial,turn:1,tractorReserve:{tractor_9:3,tractor_10:4}}),/Insufficient/);
 assert.equal(weaponReadiness({trial,mountId:'heavy_1',gun:1,turn:1}).ready,true);assert.equal(weaponReadiness({trial,mountId:'heavy_1',gun:2,turn:1}).ready,true);
 trial.condition.damage.tracks.heavy_1.marked=1;const c=resolveShipCritical(trial,1,{systemId:'heavy_1',kind:'damage',excess:0},19);
 assert.deepEqual(c.trial.condition.effects.weapons.heavy_1.destroyedGuns,[2]);assert.equal(weaponReadiness({trial:c.trial,mountId:'heavy_1',gun:2,turn:1}).ready,false);
 trial.condition.damage.tracks.tractor_9.marked=1;trial.condition.damage.criticalCandidates=['tractor_9'];assert.equal(criticalChecksForShip(trial,1).length,0);
});
