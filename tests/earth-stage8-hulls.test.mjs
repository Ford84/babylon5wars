import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {registryProblems} from '../shared/ship-activation-registry.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {validMagazineTracks,magazineTracks} from '../shared/missile-magazine-tracks.mjs';
import {purchaseMissileMagazine} from '../shared/ship-missile-technology.mjs';
const pulse='earth-hyperion-pulse-cruiser-v2-2e-sf',patrol='earth-hyperion-patrol-cruiser-v2-2e-v4',hecate='earth-hecate-alpha-v1-2e-v3',olympus='earth-olympus-alpha-v1-2e-dw';
for(const [id,points,systems,cells,mounts] of [[pulse,740,34,519,16],[patrol,750,34,533,16],[hecate,615,32,496,14],[olympus,500,25,314,9]]){
 test(id+' canonical registration and assets',async()=>{
  const h=getBuiltinShip(id);assert.equal(h.combatPoints,points);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.scs.systems.length,systems);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),cells);assert.equal(h.weaponMounts.length,mounts);assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(s=>s.id===id)),[]);
 });
 test(id+' complete physical hit-chart destinations',()=>{
  const h=getBuiltinShip(id);for(const incoming of ['forward','aft','port','starboard'])for(const locationRoll of Array.from({length:20},(_,i)=>i+1))for(const primaryRoll of Array.from({length:20},(_,i)=>i+1))for(const sideChoice of (h.hitCharts[incoming]? [null]:['forward','aft'])){
   const r=vorchanHitToken({incoming,locationRoll,primaryRoll,sideChoice,libraryId:id});assert.equal(r.requiresChoice,false);assert.ok(r.candidates.length,JSON.stringify({incoming,locationRoll,primaryRoll,r}));assert.ok(r.candidates.every(x=>h.scs.systems.some(s=>s.id===x)));
  }
 });
}
test('Patrol aft chart uses aft pulse mounts rather than side weapons',()=>{for(const locationRoll of [10,11])assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll,libraryId:patrol}).candidates,['w_08','w_09']);});
test('Hecate restricted deployment 10 percent uses existing fleet rule',()=>{
 const members=[{user_id:'p'}],entry=id=>({ownerId:'p',catalogId:id}),base='earth-hyperion-v3-2e-sf';assert.equal(fleetDeploymentLimits([entry(hecate),...Array.from({length:9},()=>entry(base))],members),true);assert.throws(()=>fleetDeploymentLimits([entry(hecate),entry(hecate),...Array.from({length:8},()=>entry(base))],members),/Limited Deployment/);assert.equal(fleetDeploymentLimits([entry(hecate),entry(hecate),...Array.from({length:9},()=>entry(base))],members),true);
});
test('Pulse Uncommon and Patrol Common restrictions use parent family',()=>{assert.throws(()=>validateVariantCounts([{record:getBuiltinShip(pulse),count:4}]),/Uncommon/);assert.equal(validateVariantCounts([{record:getBuiltinShip(patrol),count:4}]),true);});
test('Olympus Alpha SO magazines and port override',()=>{const h=getBuiltinShip(olympus);assert.equal(validMagazineTracks(h),true);assert.deepEqual(magazineTracks(h).map(x=>[x.mountId,x.capacity,x.rectangles.length]),[['w_06',12,12],['w_07',12,12]]);assert.equal(purchaseMissileMagazine('class-so-missile-rack').stored,12);assert.throws(()=>purchaseMissileMagazine('class-so-missile-rack',{B:13}),/capacity/);assert.deepEqual(vorchanHitToken({incoming:'port',locationRoll:20,libraryId:olympus}).candidates,['command']);assert.equal(h.weaponMounts.find(m=>m.mountNumber===9).arc.coverageDegrees,360);});
test('registry remains consistent, carrier remains disabled',()=>{assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);assert.equal(getBuiltinShip('earth-tethys-light-escort-carrier-v2-2e-sf'),null);});
