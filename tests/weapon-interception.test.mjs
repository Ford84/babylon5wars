import test from 'node:test';
import assert from 'node:assert/strict';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
const attack={shipId:'a',mountId:'plasma_forward',gun:1,role:'offensive',targetId:'b',order:1,chargeTurns:1};
const guns=[1,2].map(gun=>({shipId:'b',mountId:'twin_nose_port',gun,role:'defensive'}));
const d=[{playerId:'p1',fire:{shots:[attack]}},{playerId:'p2',fire:{shots:guns}}];
const a=guns.map(g=>({...g,attackId:'a:plasma_forward:1'}));
test('one and two reserved twin guns intercept one shot, with -2 then -1 degradation',()=>{
 assert.equal(interceptModifiers({declarations:d,defences:[{playerId:'p2',defence:{assignments:a.slice(0,1)}}]})['a:plasma_forward:1'].total,-2);
 const result=interceptModifiers({declarations:d,defences:[{playerId:'p2',defence:{assignments:a}}]})['a:plasma_forward:1'];
 assert.equal(result.total,-3);assert.deepEqual(result.contributions.map(x=>x.modifier),[-2,-1]);
});
test('interception cannot reuse a gun, intercept an unannounced shot or target a different ship',()=>{
 assert.throws(()=>interceptModifiers({declarations:d,defences:[{playerId:'p2',defence:{assignments:[a[0],a[0]]}}]}),/duplicated/);
 assert.throws(()=>interceptModifiers({declarations:d,defences:[{playerId:'p2',defence:{assignments:[{...a[0],attackId:'missing'}]}}]}),/Invalid/);
 assert.throws(()=>interceptModifiers({declarations:d,defences:[{playerId:'p1',defence:{assignments:[a[0]]}}]}),/Invalid/);
});
test('unverified public capability claims cannot grant advanced interception',()=>{
 const ships=[{id:'a',owner_id:'p1',public_state:{libraryId:'demo'}},{id:'b',owner_id:'p2',public_state:{firstOne:{technology:true,capabilities:{advancedDefensiveFire:true}}}}];
 const result=interceptModifiers({declarations:d,defences:[{playerId:'p2',defence:{assignments:a.slice(0,1)}}],ships,scenario:{firstOneRules:{doubleYoungerRaceInterception:true}}});
 assert.equal(result['a:plasma_forward:1'].total,-2);
});

import {hullProfile} from '../shared/hull-registry.mjs';
import {modernProfiles,dischargeWeaponId} from '../shared/vorlon-modern-weapons.mjs';
test('reviewed Vorlon defensive gun doubles against Younger Race only when selected',()=>{
 const hull=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),profile=modernProfiles(hull).discharge,mount=hull.weaponMounts.find(m=>m.weaponId===dischargeWeaponId(modernProfiles(hull)));
 const reserve={shipId:'b',mountId:mount.id,gun:1,role:'defensive',mode:profile.modes[0],vorlon:{kind:'discharge',mountIds:[mount.id],profile}};
 const declarations=[d[0],{playerId:'p2',fire:{shots:[reserve]}}],defences=[{playerId:'p2',defence:{assignments:[{...reserve,attackId:'a:plasma_forward:1'}]}}],ships=[{id:'a',owner_id:'p1',public_state:{libraryId:'centauri-vorchan-v3-2e-sf'}},{id:'b',owner_id:'p2',public_state:{libraryId:hull.id}}];
 const args={declarations,defences,ships};
 const ordinary=interceptModifiers(args)['a:plasma_forward:1'];assert.equal(ordinary.total,-2);
 const enhanced=interceptModifiers({...args,scenario:{firstOneRules:{doubleYoungerRaceInterception:true}}})['a:plasma_forward:1'];assert.equal(enhanced.total,-4);
});
