import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {registryProblems} from '../shared/ship-activation-registry.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {interceptorWebModifier} from '../shared/interceptor-rules.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
const a='earth-artemis-alpha-v1-2e-v3',l='earth-laertes-police-corvette-v1-2e-v3';
const rows=[[a,475,26,272,12],[l,325,20,162,8]];
for(const [id,points,systems,cells,mounts] of rows){
 test(id+' source-reviewed registry and assets',async()=>{
  const h=getBuiltinShip(id);assert.equal(h.combatPoints,points);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.equal(h.scs.systems.length,systems);assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),cells);assert.equal(h.weaponMounts.length,mounts);
  const raw=IMPORTED_SHIP_SOURCES.find(s=>s.id===id);assert.deepEqual(await verifyActivation(raw),[]);
 });
 test(id+' printed hit charts have physical destinations',()=>{
  const h=getBuiltinShip(id);for(const incoming of ['forward','aft'])for(let locationRoll=1;locationRoll<=20;locationRoll++)for(const primaryRoll of [1,12,20]){
   const r=vorchanHitToken({incoming,locationRoll,primaryRoll,libraryId:id});assert.equal(r.requiresChoice,false);assert.ok(r.candidates.length,JSON.stringify({incoming,locationRoll,primaryRoll,r}));assert.ok(r.candidates.every(x=>h.scs.systems.some(s=>s.id===x)));
  }
 });
 test(id+' prototype interceptor web uses the bare defence and -2 modifier',()=>{
  const h=getBuiltinShip(id),w=h.weapons.find(w=>w.id==='interceptor-prototype');assert.equal(w.intercept,-2);assert.equal(interceptorWebModifier({faction:h.faction,mounts:[{weapon:w,powered:true,covers:true,mode:'defensive'}]}),-2);assert.equal(interceptorWebModifier({faction:h.faction,mounts:[{weapon:w,powered:false,covers:true,mode:'defensive'}]}),0);
 });
}
test('Laertes aft engine and shared single structure are not mistaken for primary engine or missing sections',()=>{
 assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:10,libraryId:l}).candidates,['engine']);for(const incoming of ['forward','aft'])assert.deepEqual(vorchanHitToken({incoming,locationRoll:11,libraryId:l}).candidates,['primary_structure']);
 assert.equal(getBuiltinShip(l).atmosphericCapable,true);
});
test('Artemis Alpha uses primary and aft plasma groups independently and Common availability',()=>{
 assert.deepEqual(vorchanHitToken({incoming:'forward',locationRoll:4,libraryId:a}).candidates,['w_01','w_03']);assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:19,primaryRoll:8,libraryId:a}).candidates,['w_02','w_04']);assert.deepEqual(vorchanHitToken({incoming:'aft',locationRoll:9,libraryId:a}).candidates,['w_05','w_06']);assert.equal(validateVariantCounts([{record:getBuiltinShip(a),count:4}]),true);
});
test('cumulative registry is consistent and pending carrier remains excluded',()=>{
 assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);assert.equal(getBuiltinShip('earth-tethys-light-escort-carrier-v2-2e-sf'),null);
});
