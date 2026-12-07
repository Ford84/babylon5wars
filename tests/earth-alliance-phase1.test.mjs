import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIP_RACES,shipRaceId} from '../shared/ship-races.mjs';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {interceptorPowerMode,interceptorAllowsRole,interceptorWebModifier} from '../shared/interceptor-rules.mjs';
test('Earth Alliance is a stable base race without model dependencies',()=>{
 assert.equal(shipRaceId({faction:'Earth Alliance'}),'earth-alliance');
 assert.equal(SHIP_RACES.filter(r=>r.faction==='Earth Alliance').length,1);
});
test('ordinary Earth Alliance cards use the shared executable weapon catalogue',()=>{
 for(const [id,mode,damage,power,fc] of [
 ['particle-cannon','Raking','2d10+15',7,[5,4,2]],
 ['railgun','Standard','3d10+3',6,[2,2,-3]],
 ['light-laser-cannon','Raking','2d10+7',3,[2,1,-2]]]){
  const w=WEAPON_CATALOG[id];assert.ok(w);assert.deepEqual(w.modes,[mode]);assert.equal(w.damage,damage);assert.equal(w.powerRequired,power);assert.deepEqual(w.fireControl,fc);
 }
 assert.equal(WEAPON_CATALOG.railgun.behaviour.armourMode,'ignore');
 assert.equal(WEAPON_CATALOG['light-laser-cannon'].intercept,null);
});
test('interceptor source cards are staged, not silently executable',()=>{
 for(const [id,rating,damage,power] of [['interceptor-prototype',-2,'1d10+3',1],['interceptor-mk-i',-3,'1d10+5',1],['interceptor-mk-ii',-4,'1d10+8',2]]){
  const w=STAGED_WEAPON_CATALOG[id];assert.ok(w);assert.equal(w.intercept,rating);assert.equal(w.damage,damage);assert.equal(w.powerRequired,power);assert.equal(WEAPON_CATALOG[id],undefined);
 }
});
test('normal mode transition disables one whole turn; initial and heavy battery choices immediate',()=>{
 assert.deepEqual(interceptorPowerMode(null,1,'offensive'),{mode:'offensive'});
 const switching=interceptorPowerMode({mode:'defensive'},2,'offensive');
 assert.deepEqual(switching,{mode:'switching',pendingMode:'offensive',readyTurn:3});
 assert.deepEqual(interceptorPowerMode(switching,3),{mode:'offensive'});
 assert.throws(()=>interceptorPowerMode(switching,2,'defensive'));
 assert.deepEqual(interceptorPowerMode({mode:'defensive'},2,'offensive',{heavyBattery:true}),{mode:'offensive'});
});
test('interceptors can only attack small craft in offensive mode',()=>{
 assert.equal(interceptorAllowsRole({mode:'offensive',role:'offensive',targetKind:'fighter-flight'}),true);
 assert.equal(interceptorAllowsRole({mode:'offensive',role:'offensive',targetKind:'ship'}),false);
 assert.equal(interceptorAllowsRole({mode:'offensive',role:'defensive'}),false);
 assert.equal(interceptorAllowsRole({mode:'defensive',role:'defensive'}),true);
 assert.equal(interceptorAllowsRole({mode:'switching',role:'defensive'}),false);
 assert.equal(interceptorAllowsRole({mode:'defensive',role:'defensive',powered:false}),false);
});
test('passive energy web is Earth-only, nonstacking, arc- and power-dependent in either mode',()=>{
 const weapon=STAGED_WEAPON_CATALOG['interceptor-mk-ii'];
 const m={weapon,powered:true,covers:true,mode:'offensive',destroyed:false};
 const calc=(mounts,extra={})=>interceptorWebModifier({faction:'Earth Alliance',mounts,...extra});
 assert.equal(calc([m,{...m,mode:'defensive'}]),-4);
 assert.equal(calc([{...m,mode:'switching'}]),0);
 assert.equal(calc([{...m,powered:false},{...m,covers:false},{...m,destroyed:true}]),0);
 assert.equal(calc([m],{reactorShutdown:true}),0);
 assert.equal(calc([m],{faction:'Belt Alliance'}),0);
});
