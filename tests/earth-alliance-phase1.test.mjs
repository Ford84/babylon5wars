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
test('all four source-backed interceptor types are registered',()=>{
 for(const [id,rating,damage,power] of [['interceptor-prototype',-2,'1d10+3',1],['interceptor-mk-i',-3,'1d10+5',1],['interceptor-mk-ii',-4,'1d10+8',2],['heavy-interceptor-battery',-4,'2d10+6',3]]){
  const w=STAGED_WEAPON_CATALOG[id];assert.ok(w);assert.equal(w.intercept,rating);assert.equal(w.damage,damage);assert.equal(w.powerRequired,power);assert.equal(WEAPON_CATALOG[id].intercept,rating);assert.equal(WEAPON_CATALOG[id].verification.registeredForShipFire,true);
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

import {modeSwitchingMounts,guardianAllowsRole,canProtectFriendly,guardianPowerMode} from '../shared/guardian-array.mjs';
import {interceptorWebForAttack} from '../shared/advanced-defences.mjs';
import {attackCalculation,fighterAttackCalculation} from '../shared/roll-presentation.mjs';
test('interceptor shares mode controls without acquiring Guardian friendly protection',()=>{
 const weapon=STAGED_WEAPON_CATALOG['interceptor-mk-i'],mount={id:'i1',weaponId:weapon.id};
 assert.deepEqual(modeSwitchingMounts({weapons:[weapon],weaponMounts:[mount]}),[mount]);
 assert.equal(canProtectFriendly(weapon),false);
 assert.equal(guardianAllowsRole({weapon,trial:{guardianModes:{i1:{mode:'offensive'}}},mountId:'i1',role:'offensive',target:{kind:'fighter-flight'}}),true);
 assert.equal(guardianAllowsRole({weapon,trial:{guardianModes:{i1:{mode:'offensive'}}},mountId:'i1',role:'defensive'}),false);
 assert.deepEqual(guardianPowerMode({},2,'offensive','i1',weapon),{mode:'switching',pendingMode:'offensive',readyTurn:3});
});
test('public web snapshot uses physical arc and public power/damage without exposing mode',()=>{
 const weapon=STAGED_WEAPON_CATALOG['interceptor-mk-i'];
 const hull={faction:'Earth Alliance',weapons:[weapon],weaponMounts:[{id:'i1',weaponId:weapon.id,arc:{start:0,end:360,coverageDegrees:360,verified:true}}]};
 const attacker={id:'a',q:1,r:0,facing:0};
 const target={id:'b',q:0,r:0,facing:0,public_state:{condition:{destroyedSystems:[],powerOff:false},deactivated:[]}};
 const web=()=>interceptorWebForAttack({attacker,target,turn:2,hull});
 assert.equal(web(),-3);
 target.public_state.deactivated=['i1'];assert.equal(web(),0);
 target.public_state.deactivated=[];target.public_state.condition.destroyedSystems=['i1'];assert.equal(web(),0);
 target.public_state.condition.destroyedSystems=[];target.public_state.condition.powerOff=true;assert.equal(web(),0);
 target.public_state.condition.powerOff=false;
 hull.weaponMounts[0].arc={start:150,end:210,coverageDegrees:60,verified:true};
 assert.equal(web(),0);
});
test('roll breakdown includes passive web separately from active interception',()=>{
 assert.ok(attackCalculation({breakdown:{baseDefence:14,rangePenalty:0,offensiveEW:0,defensiveEW:0,fireControl:0,interceptorWeb:-3},intercept:{total:-2}}).some(x=>x.includes('Interceptor Energy Web')));
 assert.ok(fighterAttackCalculation({baseDefence:14,offensiveBonus:0,rangePenalty:0,interceptorWeb:-3}).some(x=>x.includes('Interceptor Energy Web')));
});

import {compatibleInterceptorGeneration} from '../shared/interceptor-rules.mjs';
test('Poseidon heavy battery and Mk-II share one nonstacking web; only heavy switches immediately',()=>{
 const heavy=WEAPON_CATALOG['heavy-interceptor-battery'],mk2=WEAPON_CATALOG['interceptor-mk-ii'],proto=WEAPON_CATALOG['interceptor-prototype'];
 assert.deepEqual([heavy.powerRequired,heavy.damage,heavy.fireControl[2],heavy.intercept],[3,'2d10+6',10,-4]);
 assert.deepEqual(guardianPowerMode({},2,'offensive','a',heavy),{mode:'offensive'});
 assert.deepEqual(guardianPowerMode({},2,'offensive','a',mk2),{mode:'switching',pendingMode:'offensive',readyTurn:3});
 assert.equal(compatibleInterceptorGeneration([mk2,heavy]),true);assert.equal(compatibleInterceptorGeneration([proto,mk2]),false);
 assert.equal(interceptorWebModifier({faction:'Earth Alliance',mounts:[mk2,heavy].map(weapon=>({weapon,powered:true,covers:true,mode:'offensive'}))}),-4);
 assert.equal(canProtectFriendly(heavy),false);
 assert.equal(guardianAllowsRole({weapon:heavy,trial:{guardianModes:{a:{mode:'offensive'}}},mountId:'a',role:'offensive',target:{kind:'fighter-flight'}}),true);
 assert.equal(guardianAllowsRole({weapon:heavy,trial:{guardianModes:{a:{mode:'offensive'}}},mountId:'a',role:'offensive',target:{kind:'ship'}}),false);
});
