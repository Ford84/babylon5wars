import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {CLASS_S_MISSILE_RACK} from '../shared/ballistic-profiles.mjs';
import {sourceHitLocationOverride} from '../shared/source-hit-location.mjs';
import {interceptorWebForAttack,publicInactiveInterceptorWeb} from '../shared/advanced-defences.mjs';
test('four EA light hulls can use the source-backed Mk-I and basic Class-S adapter',()=>{
 const i=WEAPON_CATALOG['interceptor-mk-i'],m=WEAPON_CATALOG['class-s-missile-rack'];
 assert.equal(i.damage,'1d10+5');assert.equal(i.intercept,-3);assert.deepEqual(i.fireControl,[null,null,6]);
 assert.equal(m.capacity,20);assert.equal(m.firingOptions[0].fixedDamage,20);assert.equal(m.firingOptions[0].turns,2);assert.equal(m.maximumLaunchRange,15);assert.equal(m.maximumTravelRange,45);assert.deepEqual(m.fireControl,[3,3,3]);assert.equal(CLASS_S_MISSILE_RACK.fixedDamage,20);
});
test('Olympus special hit location applies only to a source-declared port natural 20',()=>{
 const hull={sourceMechanics:[{id:'port-natural-twenty-command'}]};
 assert.deepEqual(sourceHitLocationOverride(hull,'port',20),{requiresChoice:false,section:'primary',token:'command',candidates:['command']});
 for(const direction of ['forward','aft','starboard'])assert.equal(sourceHitLocationOverride(hull,direction,20),null);
 assert.equal(sourceHitLocationOverride(hull,'port',19),null);assert.equal(sourceHitLocationOverride({},'port',20),null);
});
test('public passive web does not disclose offensive or defensive mode, and switching mount is inactive',()=>{
 const weapon=WEAPON_CATALOG['interceptor-mk-i'],hull={faction:'Earth Alliance',weapons:[weapon],weaponMounts:[{id:'w_01',weaponId:weapon.id,arc:{start:0,end:360,coverageDegrees:360,verified:true}}]};
 const own={private_state:{trial:{guardianModes:{w_01:{mode:'switching',pendingMode:'offensive',readyTurn:3}}}}};
 assert.deepEqual(publicInactiveInterceptorWeb(own,2,hull),['w_01']);assert.deepEqual(publicInactiveInterceptorWeb(own,3,hull),[]);
 const attacker={id:'a',q:1,r:0,facing:0},target={id:'b',q:0,r:0,facing:0,public_state:{condition:{destroyedSystems:[],powerOff:false},deactivated:[],inactiveInterceptorWeb:['w_01']}};
 assert.equal(interceptorWebForAttack({attacker,target,turn:2,hull}),0);
 target.public_state.inactiveInterceptorWeb=[];assert.equal(interceptorWebForAttack({attacker,target,turn:3,hull}),-3);
});

import {magazineTrackMarkers,validMagazineTracks} from '../shared/missile-magazine-tracks.mjs';
test('magazine overlay counts expended rounds separately for each launcher and stays private',()=>{
 const track=id=>({mountId:id,capacity:20,damageBoxes:Array.from({length:20},(_,i)=>({id:id+':'+i,rect:[i*6,id==='a'?10:20,i*6+5,id==='a'?15:25]}))});
 const h={weaponMounts:[{id:'a',weaponId:'class-s-missile-rack'},{id:'b',weaponId:'class-s-missile-rack'}],sourceMechanics:[{id:'class-s-missile-magazine',printedData:{magazines:[track('a'),track('b')]}}]};
 assert.equal(validMagazineTracks(h),true);
 assert.deepEqual(magazineTrackMarkers(h,undefined),[]);
 const own={ballisticLaunchers:{a:{stored:18},b:{stored:0}}};
 const markers=magazineTrackMarkers(h,own);
 assert.equal(markers.filter(b=>b.mountId==='a').length,2);assert.equal(markers.filter(b=>b.mountId==='b').length,20);
 h.sourceMechanics[0].printedData.magazines[1].damageBoxes[0].rect=[0,10,5,15];assert.equal(validMagazineTracks(h),false);
});
